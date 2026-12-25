/**
 * Action Service
 * 
 * Main service that orchestrates the entire action flow:
 * 1. Retrieves action configuration
 * 2. Validates parameters
 * 3. Checks authorization
 * 4. Executes GraphQL operation
 * 5. Triggers notifications (async)
 * 6. Returns result with update strategy
 * 
 * Validates: Requirements 1.1, 1.4, 9.1, 9.2
 */

import type {
  ActionContext,
  ActionResult
} from './types.js';
import { ActionError } from './errors.js';
import { actionRegistry } from './registry.js';
import { ValidationEngine } from './ValidationEngine.js';
import { AuthorizationEngine } from './AuthorizationEngine.js';
import { StrapiClient } from './StrapiClient.js';
import { migrationMetrics } from '../metrics/MigrationMetrics.js';
import { createLogger } from '../log.js';
import { readToolset } from '../plugins/installs.js';
import { pluginOfAction } from '$lib/plugins/builtin';
import { isPluginOn } from '$lib/plugins/toolset';
import type { RealtimeBroadcaster } from '../realtime/broadcaster.js';
import { acting, actor } from '../dataLayer/actor';
import { reasonText } from './reasonText.js';

// Import to trigger action registration
import './configs/index.js';

/** Custom error class for action execution errors — see ./errors.ts. */
export { ActionError };

/**
 * The result the notifier sees, carrying the strategy the initiator gets.
 *
 * The socket payload takes its `updateStrategy` from the result it is handed,
 * so a strategy declared only on the config — not returned by the handler —
 * used to reach the initiating tab and nobody else (REALTIME_TRACKING B1).
 * Only a plain-object result is extended; anything else goes through as is.
 */
export function withUpdateStrategy(result: unknown, strategy: ActionResult['updateStrategy']): unknown {
  if (!strategy || !result || typeof result !== 'object' || Array.isArray(result)) return result;
  if ((result as any).updateStrategy) return result;
  return { ...(result as Record<string, unknown>), updateStrategy: strategy };
}

/**
 * Logger interface for dependency injection
 */
export interface ILogger {
  info(message: string, data?: any): void;
  warn(message: string, data?: any): void;
  error(message: string, data?: any): void;
  debug(message: string, data?: any): void;
}

/**
 * Default logger implementation.
 *
 * Delegates to the structured logger (`$lib/server/log.js`), so every action
 * execution arrives in Axiom as queryable fields (`actionKey`, `userId`,
 * `duration`, …) instead of a `[INFO] …` string the shipper cannot parse.
 * `action: true` marks the lines so an action-only view is one filter.
 */
class ActionLogger implements ILogger {
  private log = createLogger({ action: true });

  /** The id of the request this action runs in, so its line and the request's are found together. */
  private withRequest(data: any): any {
    const reqId = actor().request;
    return reqId ? { reqId, ...data } : data;
  }

  info(message: string, data?: any): void {
    this.log.info(message, this.withRequest(data));
  }

  warn(message: string, data?: any): void {
    this.log.warn(message, this.withRequest(data));
  }

  error(message: string, data?: any): void {
    this.log.error(message, this.withRequest(data));
  }

  debug(message: string, data?: any): void {
    this.log.debug(message, this.withRequest(data));
  }
}

/**
 * Notification orchestrator interface for dependency injection
 */
export interface INotificationOrchestrator {
  notify(
    config: any,
    actionParams: Record<string, any>,
    actionResult: any,
    context: ActionContext
  ): Promise<void>;
}

/**
 * Action Service
 * 
 * Orchestrates the complete action execution flow with validation,
 * authorization, persistence, and notifications.
 */
export class ActionService {
  private logger: ILogger;

  constructor(
    private validator: ValidationEngine,
    private authorizer: AuthorizationEngine,
    private strapiClient: StrapiClient,
    private notifier?: INotificationOrchestrator,
    logger?: ILogger,
    private realtime?: RealtimeBroadcaster
  ) {
    this.logger = logger || new ActionLogger();
  }

  /** Step 5d — see the call site. Never throws, never awaited. */
  private runFulfillment(actionKey: string, params: Record<string, any>, result: any, context: ActionContext): void {
    const r = result?.data ?? result ?? {};
    const orderId = r?.orderId != null ? String(r.orderId) : null;
    const projectId = params?.projectId != null ? String(params.projectId) : null;
    if (!orderId || !projectId) return;

    const paid =
      (actionKey === 'createPaidOrder' && r.status === 'paid') ||
      (actionKey === 'confirmOrderPayment' && r.status === 'paid');
    const cancelled = actionKey === 'cancelOrder' && r.status === 'cancelled' && r.alreadyCancelled !== true;
    // Shipped / delivered from the orders screen, an API key or an agent: the
    // acts that were waiting to make that change follow it (A2).
    const moved =
      (actionKey === 'markOrderShipped' || actionKey === 'markOrderFulfilled') &&
      r.changed === true &&
      (r.status === 'shipped' || r.status === 'fulfilled');
    if (!paid && !cancelled && !moved) return;

    import('../fulfillment/apply.js')
      .then(async ({ applyFulfillment, closeFulfillmentActs, restoreOrderStock, settleEffectActs }) => {
        if (moved) {
          await settleEffectActs({
            projectId,
            orderId,
            status: r.status,
            context,
            strapi: this.strapiClient,
            runAction: (key, p, ctx) => this.executeAction(key, p, ctx),
            notifier: this.notifier
          });
          return;
        }
        if (cancelled) {
          await closeFulfillmentActs({ orderId, context, strapi: this.strapiClient });
          // A cancel that restocked the shop (before shipping, by default) gives
          // the resources back what the order took too (PLAN_SHOP_OPERATIONS A3).
          if (r.restocked === true) {
            await restoreOrderStock({ projectId, orderId, context, strapi: this.strapiClient });
          }
          return;
        }
        await applyFulfillment({
              event: 'order.paid',
              projectId,
              orderId,
              context,
              strapi: this.strapiClient,
              runAction: (key, p, ctx) => this.executeAction(key, p, ctx),
              notifier: this.notifier,
              // A provider's retry of a finished order completes quietly.
              announce: r.duplicated !== true && r.changed !== false
            });
      })
      .catch((err) => {
        this.logger.warn('Order automation error', {
          actionKey,
          orderId,
          error: err instanceof Error ? err.message : String(err)
        });
      });
  }

  /**
   * Execute an action
   *
   * This is the main entry point for action execution. It orchestrates
   * the entire flow from validation to notification.
   * 
   * @param actionKey - The unique identifier for the action
   * @param params - Parameters for the action
   * @param context - Execution context (user, JWT, language, etc.)
   * @returns Action result with success status and data or error
   */
  executeAction(
    actionKey: string,
    params: Record<string, any>,
    context: ActionContext
  ): Promise<ActionResult> {
    // What it writes is recorded as this person's, by this action ($lib/dataLayer/audit).
    return acting({ user: context.userId, action: actionKey }, () => this.perform(actionKey, params, context));
  }

  private async perform(
    actionKey: string,
    params: Record<string, any>,
    context: ActionContext
  ): Promise<ActionResult> {
    const startTime = Date.now();

    // Log the action request
    this.logger.info('Action execution started', {
      actionKey,
      userId: context.userId,
      timestamp: new Date().toISOString()
    });

    try {
      // Step 1: Get action configuration
      const config = actionRegistry.get(actionKey);
      if (!config) {
        throw new ActionError(
          'UNKNOWN_ACTION',
          `Action "${actionKey}" not found in registry`
        );
      }

      this.logger.debug('Action configuration retrieved', {
        actionKey,
        description: config.description
      });

      // Step 2: Validate parameters
      const validationResult = await this.validator.validate(
        params,
        config.paramSchema
      );

      if (!validationResult.valid) {
        throw new ActionError(
          'VALIDATION_FAILED',
          'Parameter validation failed',
          validationResult.errors
        );
      }

      this.logger.debug('Parameter validation passed', { actionKey });

      // Step 3: Check authorization
      const authResult = await this.authorizer.authorize(
        context.userId,
        config.authRules,
        params,
        context
      );

      if (!authResult.authorized) {
        throw new ActionError(
          'UNAUTHORIZED',
          authResult.reason || 'User is not authorized to perform this action'
        );
      }

      this.logger.debug('Authorization check passed', {
        actionKey,
        userId: context.userId
      });

      // Step 3b: a tool the rikma put away starts nothing new (PLAN_PLUGINS).
      // Only the actions a plugin lists: what is already running stays answerable.
      const plugin = pluginOfAction(actionKey);
      if (plugin && params.projectId != null) {
        const tools = await readToolset(
          (qid, vars) => this.strapiClient.execute(qid, vars, undefined, context.fetch),
          String(params.projectId)
        );
        if (!isPluginOn(tools, plugin)) {
          throw new ActionError('TOOL_OFF', 'This tool is not on in the rikma. Propose adding it, or bringing it back, to start something new with it.', {
            plugin,
            projectId: String(params.projectId)
          });
        }
      }

      // Step 4: Execute Operation
      let result;

      if (typeof config.graphqlOperation === 'function') {
        // Execute custom handler
        result = await config.graphqlOperation(
          params,
          context,
          {
            strapi: this.strapiClient,
            notifier: this.notifier
          }
        );
      } else {
        // Execute GraphQL operation
        result = await this.strapiClient.execute(
          config.graphqlOperation,
          params,
          context.jwt,
          context.fetch
        );
      }

      // Use the result variable for consistency (renaming strapiResult to result in subsequent code)
      const strapiResult = result;

      // Check if handler returned updateStrategy (for dynamic strategies)
      const handlerUpdateStrategy = (strapiResult as any)?.updateStrategy;
      const finalUpdateStrategy = handlerUpdateStrategy || config.updateStrategy;

      this.logger.debug('Strapi operation completed', {
        actionKey,
        hasData: !!strapiResult.data,
        hasHandlerUpdateStrategy: !!handlerUpdateStrategy
      });

      // Step 5: Trigger notifications (async, don't wait)
      if (
        config.notification &&
        this.notifier &&
        (config.notification.when?.(params, withUpdateStrategy(strapiResult, finalUpdateStrategy)) ?? true)
      ) {
        // Fire and forget - notifications shouldn't block the response
        this.notifier.notify(
          config.notification,
          params,
          withUpdateStrategy(strapiResult, finalUpdateStrategy),
          context
        ).catch(err => {
          // Log notification errors but don't fail the action
          this.logger.error('Notification error', {
            actionKey,
            error: err instanceof Error ? err.message : String(err),
            stack: err instanceof Error ? err.stack : undefined
          });
        });

        this.logger.debug('Notifications triggered', { actionKey });
      }

      // Step 5a: Realtime — what changed, for every screen that shows it.
      // Independent of `notification` (that one talks to people) and published
      // on every success; fire-and-forget like the notifications.
      if (config.realtime && this.realtime) {
        const realtimeResult = withUpdateStrategy(strapiResult, finalUpdateStrategy);
        Promise.resolve()
          .then(() => this.realtime!.publish(actionKey, config.realtime!, params, realtimeResult, context))
          .catch(err => {
            this.logger.warn('Realtime publish error', {
              actionKey,
              error: err instanceof Error ? err.message : String(err)
            });
          });
      }

      // Step 5b: Mirrored-task sync (PLAN_EXTERNAL_TASKS_API).
      // A task that mirrors something — an external system's item, or a 1lev1
      // site report — syncs back when a human accepts, advances or finishes it.
      // Fire-and-forget like notifications: an unreachable receiver must never
      // fail the member's action.
      //
      // The module is imported lazily because its signing secret reads
      // API_KEY_NONCE at load time, and the action system has to stay
      // importable in environments that never issue an API key.
      if (actionKey === 'createTask' || actionKey === 'updateTask') {
        import('../webhooks/dispatch.js')
          .then(({ onTaskChanged }) =>
            onTaskChanged({
              actionKey,
              params,
              result: strapiResult,
              context,
              strapi: this.strapiClient
            })
          )
          .catch((err) => {
            this.logger.warn('Mirrored-task sync error', {
              actionKey,
              error: err instanceof Error ? err.message : String(err)
            });
          });
      }

      // Step 5b′: A lead follows its task (PLAN_LEADS §3) — taking it owns
      // the lead, handing it back releases it, "done" marks a new lead
      // contacted. Same fire-and-forget rule as the mirrored-task sync.
      if (actionKey === 'updateTask') {
        import('../leads/taskSync.js')
          .then(({ syncLeadFromTask }) =>
            syncLeadFromTask({ params, context, strapi: this.strapiClient })
          )
          .catch((err) => {
            this.logger.warn('Lead task sync error', {
              actionKey,
              error: err instanceof Error ? err.message : String(err)
            });
          });
      }

      // Step 5b″: Lead webhooks (PLAN_LEADS §7.4) — the site that sent a lead
      // hears it arrived and when its status moves. Ids and status only.
      if (
        actionKey === 'createLead' ||
        actionKey === 'updateLeadStatus' ||
        actionKey === 'logLeadActivity'
      ) {
        import('../webhooks/leadEvents.js')
          .then(({ onLeadChanged }) =>
            onLeadChanged({
              actionKey,
              params,
              result: strapiResult,
              context,
              strapi: this.strapiClient
            })
          )
          .catch((err) => {
            this.logger.warn('Lead webhook error', {
              actionKey,
              error: err instanceof Error ? err.message : String(err)
            });
          });
      }

      // Step 5b‴: A lead follows its money (PLAN_LEADS §4.0, L3a) — an order
      // on the table makes it `offered`, a paid order or a sale reported with
      // `leadId` makes it `won`, a cancelled order sends it back to `talking`.
      // Fire-and-forget: a lead that failed to follow never fails a payment.
      if (
        actionKey === 'createPaidOrder' ||
        actionKey === 'confirmOrderPayment' ||
        actionKey === 'cancelOrder' ||
        actionKey === 'expireOrder' ||
        (actionKey === 'createSale' && params?.leadId)
      ) {
        import('../leads/moneySync.js')
          .then(({ syncLeadsAfterMoney }) =>
            syncLeadsAfterMoney({ actionKey, params, result: strapiResult, context, strapi: this.strapiClient })
          )
          .catch((err) => {
            this.logger.warn('Lead money sync error', {
              actionKey,
              error: err instanceof Error ? err.message : String(err)
            });
          });
      }

      // Step 5c: Order webhooks (PLAN_SHOP_CUSTOMER_EXPERIENCE §5.6) — the
      // storefront hears about its orders and stock. Same fire-and-forget rule.
      if (
        actionKey === 'createPaidOrder' ||
        actionKey === 'confirmOrderPayment' ||
        actionKey === 'cancelOrder' ||
        actionKey === 'markOrderShipped' ||
        actionKey === 'markOrderFulfilled' ||
        actionKey === 'setShopStock'
      ) {
        import('../webhooks/orderEvents.js')
          .then(({ onOrderChanged }) =>
            onOrderChanged({
              actionKey,
              params,
              result: strapiResult,
              context,
              strapi: this.strapiClient
            })
          )
          .catch((err) => {
            this.logger.warn('Order webhook error', {
              actionKey,
              error: err instanceof Error ? err.message : String(err)
            });
          });
      }

      // Step 5c': the buyer's mail (received / paid / shipped / tracking / cancelled) —
      // $lib/server/shop/orderMail. Same fire-and-forget rule: a mail that does
      // not go out is a log line, never a failed order.
      if (
        actionKey === 'createPaidOrder' ||
        actionKey === 'confirmOrderPayment' ||
        actionKey === 'markOrderShipped' ||
        actionKey === 'setOrderTracking' ||
        actionKey === 'cancelOrder'
      ) {
        import('../shop/orderMailHook.js')
          .then(({ onOrderMail }) =>
            onOrderMail({
              actionKey,
              params,
              result: strapiResult,
              context,
              strapi: this.strapiClient
            })
          )
          .catch((err) => {
            this.logger.warn('Order mail error', {
              actionKey,
              error: err instanceof Error ? err.message : String(err)
            });
          });
      }

      // Step 5d: Order automation (PLAN_SHOP_OPERATIONS §3, A1) — a paid
      // order opens the acts the rikma's agreed steps ask for; a cancelled one
      // closes the open ones. After the order and sales are written, and
      // fire-and-forget: a failure is flagged on the order (`fulfillmentPending`)
      // and never fails an order the buyer already paid for.
      this.runFulfillment(actionKey, params, strapiResult, context);

      // Calculate execution time
      const executionTime = Date.now() - startTime;

      // Record migration metrics
      migrationMetrics.record({
        system: 'action',
        actionKey,
        userId: context.userId,
        success: true,
        responseTime: executionTime
      });

      // Log successful completion
      this.logger.info('Action execution completed', {
        actionKey,
        userId: context.userId,
        executionTime: `${executionTime}ms`,
        timestamp: new Date().toISOString()
      });

      // Step 6: Return result with update strategy
      // Extract data from result if it's wrapped in an object with updateStrategy
      const resultData = (strapiResult as any)?.data !== undefined 
        ? (strapiResult as any).data 
        : strapiResult;

      return {
        success: true,
        data: resultData,
        updateStrategy: finalUpdateStrategy
      };

    } catch (error) {
      // Calculate execution time
      const executionTime = Date.now() - startTime;

      // Handle different error types
      if (error instanceof ActionError) {
        // Record migration metrics for failure
        migrationMetrics.record({
          system: 'action',
          actionKey,
          userId: context.userId,
          success: false,
          responseTime: executionTime,
          error: error.message
        });

        // Log action errors
        this.logger.error('Action execution failed', {
          actionKey,
          userId: context.userId,
          errorCode: error.code,
          errorMessage: error.message,
          reason: reasonText(error.details),
          executionTime: `${executionTime}ms`,
          timestamp: new Date().toISOString()
        });

        return {
          success: false,
          error: error.toErrorObject()
        };
      }

      // Handle Strapi errors
      if (error && typeof error === 'object' && 'errors' in error) {
        // Record migration metrics for Strapi failure
        migrationMetrics.record({
          system: 'action',
          actionKey,
          userId: context.userId,
          success: false,
          responseTime: executionTime,
          error: 'STRAPI_ERROR'
        });

        // Extract detailed error information
        const strapiErrors = (error as any).errors || [];
        const firstError = strapiErrors[0] || {};

        this.logger.error('Strapi operation failed', {
          actionKey,
          userId: context.userId,
          errors: strapiErrors,
          queryId: firstError.extensions?.queryId,
          variables: firstError.extensions?.variables,
          responseBody: firstError.extensions?.responseBody,
          executionTime: `${executionTime}ms`,
          timestamp: new Date().toISOString()
        });

        return {
          success: false,
          error: {
            code: 'STRAPI_ERROR',
            message: 'Database operation failed',
            details: strapiErrors
          }
        };
      }

      // Handle unexpected errors
      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;

      // Record migration metrics for unexpected failure
      migrationMetrics.record({
        system: 'action',
        actionKey,
        userId: context.userId,
        success: false,
        responseTime: executionTime,
        error: errorMessage
      });

      this.logger.error('Unexpected error during action execution', {
        actionKey,
        userId: context.userId,
        error: errorMessage,
        stack: errorStack,
        executionTime: `${executionTime}ms`,
        timestamp: new Date().toISOString()
      });

      return {
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
          details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
        }
      };
    }
  }
}
