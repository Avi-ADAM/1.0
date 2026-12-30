# Strapi GraphQL Schema Reference
> Auto-generated from `src/generated/graphql.ts`
> Last updated: 2026-12-30
> Source: `codegen.ts` → `http://localhost:1337/graphql`

This file provides a compact reference of all types available from the Strapi backend.
AI agents should use this to validate that code follows the correct schema.

---

## 📋 How to Use These Types

```typescript
// Import types from the generated file
import type { UsersPermissionsUser, Project, Act } from '$generated/graphql';

// Or from the index
import type { UsersPermissionsUser } from '../generated/graphql';

// Use with Strapi helpers from src/lib/types/strapiTypes.ts
import type { StrapiEntity, StrapiCollection, StrapiMedia } from '$lib/types/strapiTypes';
```

---

## 🏗️ Content Type Entities (163)

These are the main content types in the Strapi backend.

### Act
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `dateF` | `Maybe<Scalars['DateTime']['output']>` |
| `dateS` | `Maybe<Scalars['DateTime']['output']>` |
| `des` | `Maybe<Scalars['String']['output']>` |
| `externalId` | `Maybe<Scalars['String']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `fulfillment_step` | `Maybe<FulfillmentStepEntityResponse>` |
| `handoffs` | `Maybe<Array<Maybe<ComponentProjectsHandoff>>>` |
| `hashivut` | `Maybe<Enum_Act_Hashivut>` |
| `isAssigned` | `Maybe<Scalars['Boolean']['output']>` |
| `link` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<ActRelationResponseCollection>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `my` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `myIshur` | `Maybe<Scalars['Boolean']['output']>` |
| `naasa` | `Maybe<Scalars['Boolean']['output']>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `order` | `Maybe<OrderEntityResponse>` |
| `order_line` | `Maybe<OrderLineEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pendm` | `Maybe<PendmEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `shem` | `Maybe<Scalars['String']['output']>` |
| `source` | `Maybe<Enum_Act_Source>` |
| `status` | `Maybe<Scalars['Int']['output']>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `taskdis` | `Maybe<Array<Maybe<ComponentProjectsTaskdis>>>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `timers` | `Maybe<TimerRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `userAndIshur` | `Maybe<Array<Maybe<ComponentNewUserAndIshur>>>` |
| `vali` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `valiIshur` | `Maybe<Scalars['Boolean']['output']>` |

### Actt
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `link` | `Maybe<Scalars['String']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### AiKey
| Field | Type |
|-------|------|
| `cipher` | `Scalars['String']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `last4` | `Maybe<Scalars['String']['output']>` |
| `provider` | `Scalars['String']['output']` |
| `testedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `userId` | `Scalars['String']['output']` |

### AmanaAnswer
| Field | Type |
|-------|------|
| `because` | `Maybe<Enum_Amanaanswer_Because>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `hear` | `Maybe<Scalars['Boolean']['output']>` |
| `intention` | `Maybe<AmanaIntentionEntityResponse>` |
| `key` | `Scalars['String']['output']` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `place` | `Maybe<CuntryEntityResponse>` |
| `proposal` | `Maybe<AmanaProposalEntityResponse>` |
| `say` | `Maybe<Scalars['Boolean']['output']>` |
| `saying` | `Maybe<AmanaSayingEntityResponse>` |
| `stop` | `Maybe<Scalars['String']['output']>` |
| `text` | `Maybe<AmanaTextEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `voter` | `Scalars['String']['output']` |

### AmanaIntention
| Field | Type |
|-------|------|
| `clause` | `Maybe<Scalars['Int']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `key` | `Scalars['String']['output']` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### AmanaProposal
| Field | Type |
|-------|------|
| `author` | `Maybe<Scalars['String']['output']>` |
| `base` | `Maybe<AmanaVersionEntityResponse>` |
| `candidateText` | `Maybe<AmanaTextEntityResponse>` |
| `candidateVersion` | `Maybe<AmanaVersionEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decidedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `intention` | `Maybe<AmanaIntentionEntityResponse>` |
| `key` | `Maybe<Scalars['String']['output']>` |
| `kind` | `Enum_Amanaproposal_Kind` |
| `lang` | `Scalars['String']['output']` |
| `origin` | `Maybe<Enum_Amanaproposal_Origin>` |
| `part` | `Maybe<Scalars['String']['output']>` |
| `sameMeaning` | `Scalars['Boolean']['output']` |
| `source` | `Maybe<Scalars['String']['output']>` |
| `state` | `Enum_Amanaproposal_State` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `words` | `Maybe<Scalars['String']['output']>` |

### AmanaSaying
| Field | Type |
|-------|------|
| `about` | `Maybe<AmanaIntentionRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `disagrees` | `Maybe<AmanaIntentionRelationResponseCollection>` |
| `key` | `Scalars['String']['output']` |
| `kind` | `Enum_Amanasaying_Kind` |
| `lang` | `Scalars['String']['output']` |
| `original` | `Maybe<AmanaSayingEntityResponse>` |
| `source` | `Maybe<Scalars['String']['output']>` |
| `sourceCheckedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `sourceUrl` | `Maybe<Scalars['String']['output']>` |
| `state` | `Enum_Amanasaying_State` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `words` | `Scalars['String']['output']` |

### AmanaSignature
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `endedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `endedBy` | `Maybe<Enum_Amanasignature_Endedby>` |
| `key` | `Scalars['String']['output']` |
| `name` | `Scalars['String']['output']` |
| `saying` | `Maybe<AmanaSayingEntityResponse>` |
| `signedAt` | `Scalars['DateTime']['output']` |
| `signedBy` | `Maybe<Scalars['String']['output']>` |
| `signer` | `Maybe<ChezinEntityResponse>` |
| `text` | `Maybe<AmanaTextEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### AmanaText
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `key` | `Scalars['String']['output']` |
| `lang` | `Scalars['String']['output']` |
| `lockedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `parts` | `Scalars['JSON']['output']` |
| `source` | `Enum_Amanatext_Source` |
| `state` | `Enum_Amanatext_State` |
| `text` | `Scalars['String']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `version` | `Maybe<AmanaVersionEntityResponse>` |

### AmanaVersion
| Field | Type |
|-------|------|
| `clause` | `Scalars['Int']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `intentions` | `Maybe<AmanaIntentionRelationResponseCollection>` |
| `key` | `Scalars['String']['output']` |
| `lockedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `number` | `Maybe<Scalars['Int']['output']>` |
| `previous` | `Maybe<AmanaVersionEntityResponse>` |
| `state` | `Enum_Amanaversion_State` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ApiKey
| Field | Type |
|-------|------|
| `allowed_origins` | `Maybe<Scalars['JSON']['output']>` |
| `callback_url` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `env` | `Maybe<Enum_Apikey_Env>` |
| `expiresAt` | `Maybe<Scalars['DateTime']['output']>` |
| `key_hash` | `Maybe<Scalars['String']['output']>` |
| `key_prefix` | `Maybe<Scalars['String']['output']>` |
| `lastUsedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `quotaPerDay` | `Maybe<Scalars['Int']['output']>` |
| `revoked` | `Maybe<Scalars['Boolean']['output']>` |
| `scopes` | `Maybe<Scalars['JSON']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `webhook_events` | `Maybe<Scalars['JSON']['output']>` |

### Argument
| Field | Type |
|-------|------|
| `arguments` | `Maybe<ArgumentRelationResponseCollection>` |
| `authorEmail` | `Maybe<Scalars['String']['output']>` |
| `authorExternalId` | `Maybe<Scalars['String']['output']>` |
| `authorName` | `Maybe<Scalars['String']['output']>` |
| `authorType` | `Maybe<Enum_Argument_Authortype>` |
| `body` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `negotiation` | `Maybe<NegotiationEntityResponse>` |
| `parent` | `Maybe<ArgumentEntityResponse>` |
| `position` | `Maybe<PositionEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `stance` | `Maybe<Enum_Argument_Stance>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `voters` | `Maybe<Scalars['JSON']['output']>` |
| `votes` | `Maybe<Scalars['Int']['output']>` |

### Ask
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `chat` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `lapsedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `shiftsMax` | `Maybe<Scalars['Int']['output']>` |
| `shiftsMin` | `Maybe<Scalars['Int']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Askm
| Field | Type |
|-------|------|
| `archived` | `Scalars['Boolean']['output']` |
| `as_project` | `Maybe<ProjectEntityResponse>` |
| `chat` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `isSelfProposal` | `Maybe<Scalars['Boolean']['output']>` |
| `nego_mashes` | `Maybe<NegoMashRelationResponseCollection>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pendingMainVote` | `Maybe<Scalars['Boolean']['output']>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `sp` | `Maybe<SpEntityResponse>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Askwant
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `chat` | `Maybe<Array<Maybe<ComponentProjectsChatre>>>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### AssistantSession
| Field | Type |
|-------|------|
| `appliedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `chezin` | `Maybe<ChezinEntityResponse>` |
| `claimExpiresAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `kind` | `Enum_Assistantsession_Kind` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `revisions` | `Maybe<Scalars['JSON']['output']>` |
| `shareExpiresAt` | `Maybe<Scalars['DateTime']['output']>` |
| `sourceText` | `Maybe<Scalars['String']['output']>` |
| `startedVia` | `Maybe<Enum_Assistantsession_Startedvia>` |
| `state` | `Maybe<Scalars['JSON']['output']>` |
| `status` | `Maybe<Enum_Assistantsession_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `version` | `Maybe<Scalars['Int']['output']>` |

### Bakasha
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `furfiled` | `Maybe<Scalars['Boolean']['output']>` |
| `mashaabim` | `Maybe<MashaabimEntityResponse>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Category
| Field | Type |
|-------|------|
| `active` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `image` | `Maybe<UploadFileEntityResponse>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<CategoryRelationResponseCollection>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `parent` | `Maybe<CategoryEntityResponse>` |
| `position` | `Maybe<Scalars['Int']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratsons` | `Maybe<RatsonRelationResponseCollection>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `slug` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Chezin
| Field | Type |
|-------|------|
| `assistant_sessions` | `Maybe<AssistantSessionRelationResponseCollection>` |
| `countries` | `Maybe<CuntryRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `deffinitions` | `Maybe<DeffinitionRelationResponseCollection>` |
| `email` | `Scalars['String']['output']` |
| `fullAgreement` | `Maybe<Scalars['Boolean']['output']>` |
| `invitedBy` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<ChezinRelationResponseCollection>` |
| `myQuotes` | `Maybe<Scalars['String']['output']>` |
| `name` | `Scalars['String']['output']` |
| `noMail` | `Maybe<Scalars['Boolean']['output']>` |
| `noOpHours` | `Maybe<Scalars['Float']['output']>` |
| `phoneNumber` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `shekelsPerHoure` | `Maybe<Scalars['Float']['output']>` |
| `signupLang` | `Maybe<Scalars['String']['output']>` |
| `signupNudgeAt` | `Maybe<Scalars['DateTime']['output']>` |
| `source` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Clause
| Field | Type |
|-------|------|
| `authorExternalId` | `Maybe<Scalars['String']['output']>` |
| `authorType` | `Maybe<Enum_Clause_Authortype>` |
| `body` | `Maybe<Scalars['String']['output']>` |
| `confirmedByAuthor` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `issue` | `Maybe<IssueEntityResponse>` |
| `negotiation` | `Maybe<NegotiationEntityResponse>` |
| `origin` | `Maybe<Enum_Clause_Origin>` |
| `position` | `Maybe<PositionEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `stanceValue` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ConsentEvent
| Field | Type |
|-------|------|
| `action` | `Scalars['String']['output']` |
| `actor` | `Scalars['String']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `eventId` | `Scalars['String']['output']` |
| `payload` | `Scalars['JSON']['output']` |
| `stateRoot` | `Maybe<Scalars['String']['output']>` |
| `subjectId` | `Maybe<Scalars['String']['output']>` |
| `subjectType` | `Maybe<Scalars['String']['output']>` |
| `ts` | `Maybe<Scalars['Long']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ContentReport
| Field | Type |
|-------|------|
| `answerUntil` | `Maybe<Scalars['DateTime']['output']>` |
| `authors` | `Maybe<Scalars['JSON']['output']>` |
| `caseId` | `Maybe<Scalars['String']['output']>` |
| `copy` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `held` | `Maybe<Scalars['Boolean']['output']>` |
| `heldUntil` | `Maybe<Scalars['DateTime']['output']>` |
| `inImage` | `Maybe<Scalars['Boolean']['output']>` |
| `itemId` | `Maybe<Scalars['String']['output']>` |
| `itemType` | `Maybe<Scalars['String']['output']>` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `log` | `Maybe<Scalars['JSON']['output']>` |
| `outcome` | `Maybe<Enum_Contentreport_Outcome>` |
| `page` | `Maybe<Scalars['String']['output']>` |
| `reason` | `Maybe<Enum_Contentreport_Reason>` |
| `reporterId` | `Maybe<Scalars['String']['output']>` |
| `status` | `Maybe<Enum_Contentreport_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `wantsReply` | `Maybe<Scalars['Boolean']['output']>` |
| `words` | `Maybe<Scalars['String']['output']>` |

### ConventionText
| Field | Type |
|-------|------|
| `conventionText` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<ConventionTextRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `type` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Cuntry
| Field | Type |
|-------|------|
| `alpha2` | `Maybe<Scalars['String']['output']>` |
| `alpha3` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `deffinitions` | `Maybe<DeffinitionRelationResponseCollection>` |
| `flug` | `Maybe<UploadFileRelationResponseCollection>` |
| `free_people` | `Maybe<ChezinRelationResponseCollection>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<CuntryRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `negotiations` | `Maybe<NegotiationRelationResponseCollection>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `signingNumber` | `Maybe<Scalars['Long']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |

### Dea
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `desc` | `Maybe<Scalars['JSON']['output']>` |
| `head` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `solutions` | `Maybe<SolutionRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |

### Deal
| Field | Type |
|-------|------|
| `costumers` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `salers` | `Maybe<ProjectRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Decision
| Field | Type |
|-------|------|
| `archEndsMembership` | `Maybe<Scalars['Boolean']['output']>` |
| `archMashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `archMatanot` | `Maybe<MatanotEntityResponse>` |
| `archMember` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `archMesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `archOpenMashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `archOpenMission` | `Maybe<OpenMissionEntityResponse>` |
| `archScope` | `Maybe<Enum_Decision_Archscope>` |
| `archSource` | `Maybe<Enum_Decision_Archsource>` |
| `archWhy` | `Maybe<Scalars['String']['output']>` |
| `archived` | `Scalars['Boolean']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decisionName` | `Maybe<Scalars['String']['output']>` |
| `discord` | `Maybe<Scalars['String']['output']>` |
| `drive` | `Maybe<Scalars['String']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `fulfillmentStep` | `Maybe<FulfillmentStepEntityResponse>` |
| `github` | `Maybe<Scalars['String']['output']>` |
| `kind` | `Maybe<Enum_Decision_Kind>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `moreHours` | `Maybe<MesimabetahalichEntityResponse>` |
| `negoarch` | `Maybe<Array<Maybe<ComponentDesisionNegoarch>>>` |
| `negodes` | `Maybe<Array<Maybe<ComponentProjectsNegodes>>>` |
| `negom` | `Maybe<Array<Maybe<ComponentProjectsNegom>>>` |
| `negopromo` | `Maybe<Array<Maybe<ComponentDesisionNegopromo>>>` |
| `negos` | `Maybe<NegoRelationResponseCollection>` |
| `negostip` | `Maybe<Array<Maybe<ComponentDesisionNegostipend>>>` |
| `newCodeLicense` | `Maybe<Scalars['String']['output']>` |
| `newCodeLicenseYears` | `Maybe<Scalars['Int']['output']>` |
| `newDormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `newFlink` | `Maybe<Scalars['String']['output']>` |
| `newHours` | `Maybe<Scalars['Int']['output']>` |
| `newLook` | `Maybe<Scalars['JSON']['output']>` |
| `newNameKind` | `Maybe<Scalars['String']['output']>` |
| `newPlaybook` | `Maybe<Scalars['String']['output']>` |
| `newPromoPolicy` | `Maybe<Scalars['JSON']['output']>` |
| `newSlug` | `Maybe<Scalars['String']['output']>` |
| `newSplitRule` | `Maybe<Scalars['JSON']['output']>` |
| `newWlink` | `Maybe<Scalars['String']['output']>` |
| `newname` | `Maybe<Scalars['String']['output']>` |
| `newpic` | `Maybe<UploadFileEntityResponse>` |
| `newprides` | `Maybe<Scalars['String']['output']>` |
| `newpubdes` | `Maybe<Scalars['String']['output']>` |
| `playbookDoc` | `Maybe<SpaceDocEntityResponse>` |
| `playbookRole` | `Maybe<TafkidimEntityResponse>` |
| `pluginChange` | `Maybe<Scalars['JSON']['output']>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `promotion` | `Maybe<PromotionEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `question` | `Maybe<Scalars['JSON']['output']>` |
| `questionRef` | `Maybe<Scalars['String']['output']>` |
| `receiptDeal` | `Maybe<SheirutEntityResponse>` |
| `rikma_event` | `Maybe<RikmaEventEntityResponse>` |
| `rikma_stake` | `Maybe<RikmaStakeEntityResponse>` |
| `sale` | `Maybe<SaleEntityResponse>` |
| `stipFunder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `stipRecipient` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `stipendPledge` | `Maybe<StipendPledgeEntityResponse>` |
| `stipendProgram` | `Maybe<StipendProgramEntityResponse>` |
| `swapDeadline` | `Maybe<Scalars['DateTime']['output']>` |
| `swapFrom` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `swapGive` | `Maybe<ShiftAssignmentEntityResponse>` |
| `swapPlan` | `Maybe<ShiftPlanEntityResponse>` |
| `swapSilence` | `Maybe<Scalars['Boolean']['output']>` |
| `swapStatus` | `Maybe<Enum_Decision_Swapstatus>` |
| `swapTake` | `Maybe<ShiftAssignmentEntityResponse>` |
| `swapTo` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `targetKind` | `Maybe<Enum_Decision_Targetkind>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `timtoM` | `Maybe<Scalars['String']['output']>` |
| `twitter` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `valluesadd` | `Maybe<VallueRelationResponseCollection>` |
| `valluesles` | `Maybe<VallueRelationResponseCollection>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `whatsapp` | `Maybe<Scalars['String']['output']>` |

### Deffinition
| Field | Type |
|-------|------|
| `countries` | `Maybe<CuntryRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `deffinitionName` | `Scalars['String']['output']` |
| `free_people` | `Maybe<ChezinRelationResponseCollection>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<DeffinitionRelationResponseCollection>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### DemoRequest
| Field | Type |
|-------|------|
| `callActId` | `Maybe<Scalars['String']['output']>` |
| `coordActId` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `email` | `Maybe<Scalars['String']['output']>` |
| `goal` | `Maybe<Scalars['String']['output']>` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `meetingId` | `Maybe<Scalars['String']['output']>` |
| `meetingLink` | `Maybe<Scalars['String']['output']>` |
| `name` | `Scalars['String']['output']` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `page` | `Maybe<Scalars['String']['output']>` |
| `phone` | `Maybe<Scalars['String']['output']>` |
| `preferredTime` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `scheduledAt` | `Maybe<Scalars['DateTime']['output']>` |
| `source` | `Maybe<Scalars['String']['output']>` |
| `status` | `Maybe<Enum_Demorequest_Status>` |
| `timeMode` | `Maybe<Enum_Demorequest_Timemode>` |
| `track` | `Maybe<Enum_Demorequest_Track>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `userId` | `Maybe<Scalars['String']['output']>` |

### DiscoveryPref
| Field | Type |
|-------|------|
| `allowDrafts` | `Maybe<Scalars['Boolean']['output']>` |
| `allowSendFor` | `Maybe<Enum_Discoverypref_Allowsendfor>` |
| `channels` | `Maybe<Scalars['JSON']['output']>` |
| `compensationAccept` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `externalSearch` | `Maybe<Scalars['Boolean']['output']>` |
| `maxPerWeek` | `Maybe<Scalars['Int']['output']>` |
| `mode` | `Maybe<Enum_Discoverypref_Mode>` |
| `offering` | `Maybe<Scalars['String']['output']>` |
| `seeking` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### EventRegistration
| Field | Type |
|-------|------|
| `answers` | `Maybe<Scalars['JSON']['output']>` |
| `consentAt` | `Maybe<Scalars['DateTime']['output']>` |
| `consentText` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `email` | `Scalars['String']['output']` |
| `event` | `RikmaEventEntityResponse` |
| `joinedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `lead` | `Maybe<LeadEntityResponse>` |
| `name` | `Scalars['String']['output']` |
| `phone` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `ref` | `Maybe<Scalars['String']['output']>` |
| `sent` | `Maybe<Scalars['JSON']['output']>` |
| `sessionKey` | `Maybe<Scalars['String']['output']>` |
| `sourceUrl` | `Maybe<Scalars['String']['output']>` |
| `status` | `Maybe<Enum_Eventregistration_Status>` |
| `token` | `Scalars['String']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `utm` | `Maybe<Scalars['JSON']['output']>` |

### Filtertag
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<FiltertagRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |

### Finiapruval
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `finnished_mission` | `Maybe<FinnishedMissionEntityResponse>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `isTimerSave` | `Maybe<Scalars['Boolean']['output']>` |
| `iskvua` | `Maybe<Scalars['Boolean']['output']>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `missname` | `Maybe<Scalars['String']['output']>` |
| `month` | `Maybe<Scalars['Date']['output']>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `timer` | `Maybe<TimerEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `what` | `Maybe<UploadFileRelationResponseCollection>` |
| `why` | `Maybe<Scalars['String']['output']>` |

### FinnishedMission
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `finiapruvals` | `Maybe<FiniapruvalRelationResponseCollection>` |
| `finish` | `Maybe<Scalars['DateTime']['output']>` |
| `hearotMeyuchadot` | `Maybe<Scalars['String']['output']>` |
| `idYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `isFinished` | `Maybe<Scalars['Boolean']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isNotFinished` | `Maybe<Scalars['Boolean']['output']>` |
| `isglobal` | `Maybe<Scalars['Boolean']['output']>` |
| `iskvua` | `Maybe<Scalars['Boolean']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<FinnishedMissionRelationResponseCollection>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `mission` | `Maybe<MissionEntityResponse>` |
| `missionName` | `Maybe<Scalars['String']['output']>` |
| `month` | `Maybe<Scalars['Date']['output']>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `total` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `what` | `Maybe<UploadFileRelationResponseCollection>` |
| `why` | `Maybe<Scalars['String']['output']>` |

### Forum
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `askm` | `Maybe<AskmEntityResponse>` |
| `asks` | `Maybe<AskRelationResponseCollection>` |
| `askwant` | `Maybe<AskwantEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `done` | `Scalars['Boolean']['output']` |
| `finiapruvals` | `Maybe<FiniapruvalRelationResponseCollection>` |
| `forum_last_seens` | `Maybe<ForumLastSeenRelationResponseCollection>` |
| `haluka` | `Maybe<HalukaEntityResponse>` |
| `lead` | `Maybe<LeadEntityResponse>` |
| `maaps` | `Maybe<MaapRelationResponseCollection>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `matanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `messages` | `Maybe<MessageRelationResponseCollection>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `pgisha` | `Maybe<PgishaEntityResponse>` |
| `pmashes` | `Maybe<PmashRelationResponseCollection>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `project_plan_boards` | `Maybe<ProjectPlanBoardRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `ratson_proposal` | `Maybe<RatsonProposalEntityResponse>` |
| `sheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `spec` | `Maybe<Enum_Forum_Spec>` |
| `subject` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ForumLastSeen
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `lastReadAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### FulfillmentStep
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `batching` | `Maybe<Enum_Fulfillmentstep_Batching>` |
| `consentState` | `Maybe<Enum_Fulfillmentstep_Consentstate>` |
| `consentedBy` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `dueHours` | `Maybe<Scalars['Int']['output']>` |
| `effect` | `Maybe<Enum_Fulfillmentstep_Effect>` |
| `exportAddress` | `Maybe<Scalars['Boolean']['output']>` |
| `fields` | `Maybe<Scalars['JSON']['output']>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `member` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `name` | `Scalars['String']['output']` |
| `per` | `Maybe<Enum_Fulfillmentstep_Per>` |
| `position` | `Maybe<Scalars['Int']['output']>` |
| `product_variants` | `Maybe<ProductVariantRelationResponseCollection>` |
| `project` | `ProjectEntityResponse` |
| `proposedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `routing` | `Maybe<Enum_Fulfillmentstep_Routing>` |
| `scope` | `Maybe<Enum_Fulfillmentstep_Scope>` |
| `tafkidim` | `Maybe<TafkidimEntityResponse>` |
| `target` | `Enum_Fulfillmentstep_Target` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `waveAt` | `Maybe<Scalars['String']['output']>` |
| `when` | `Maybe<Scalars['JSON']['output']>` |

### FxRate
| Field | Type |
|-------|------|
| `base` | `Scalars['String']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `date` | `Scalars['String']['output']` |
| `fetchedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `rates` | `Scalars['JSON']['output']` |
| `source` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### GrowthProspect
| Field | Type |
|-------|------|
| `activity` | `Maybe<Scalars['JSON']['output']>` |
| `category` | `Maybe<Scalars['String']['output']>` |
| `city` | `Maybe<Scalars['String']['output']>` |
| `country` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdByUid` | `Maybe<Scalars['String']['output']>` |
| `dedupeKeys` | `Maybe<Scalars['JSON']['output']>` |
| `email` | `Maybe<Scalars['String']['output']>` |
| `fieldSources` | `Maybe<Scalars['JSON']['output']>` |
| `followUpAt` | `Maybe<Scalars['DateTime']['output']>` |
| `furthest` | `Maybe<Enum_Growthprospect_Furthest>` |
| `keywords` | `Maybe<Scalars['JSON']['output']>` |
| `lang` | `Maybe<Enum_Growthprospect_Lang>` |
| `name` | `Scalars['String']['output']` |
| `nextAction` | `Maybe<Scalars['String']['output']>` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `onboarding` | `Maybe<Scalars['JSON']['output']>` |
| `openedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `outreach` | `Maybe<Scalars['JSON']['output']>` |
| `phone` | `Maybe<Scalars['String']['output']>` |
| `profile` | `Maybe<Scalars['JSON']['output']>` |
| `region` | `Maybe<Scalars['String']['output']>` |
| `research` | `Maybe<Scalars['JSON']['output']>` |
| `rikmaId` | `Maybe<Scalars['String']['output']>` |
| `services` | `Maybe<Scalars['JSON']['output']>` |
| `size` | `Maybe<Scalars['String']['output']>` |
| `sources` | `Maybe<Scalars['JSON']['output']>` |
| `stage` | `Enum_Growthprospect_Stage` |
| `stageChangedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `uid` | `Scalars['String']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `website` | `Maybe<Scalars['String']['output']>` |

### Haamada
| Field | Type |
|-------|------|
| `amount` | `Maybe<Scalars['Float']['output']>` |
| `comition` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `haamadapruv` | `Maybe<HaamadapruvEntityResponse>` |
| `isReturned` | `Scalars['Boolean']['output']` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `rikmashes` | `Maybe<RikmashRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Haamadapruv
| Field | Type |
|-------|------|
| `archived` | `Scalars['Boolean']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `haamada` | `Maybe<HaamadaEntityResponse>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Haluka
| Field | Type |
|-------|------|
| `adjustDirection` | `Maybe<Enum_Haluka_Adjustdirection>` |
| `adjustReason` | `Maybe<Scalars['String']['output']>` |
| `amount` | `Maybe<Scalars['Float']['output']>` |
| `autoApproved` | `Maybe<Scalars['Boolean']['output']>` |
| `chatre` | `Maybe<Array<Maybe<ComponentProjectsChatre>>>` |
| `confirmed` | `Scalars['Boolean']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `dueAt` | `Maybe<Scalars['DateTime']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `isSiteShare` | `Maybe<Scalars['Boolean']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<HalukaRelationResponseCollection>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `overdueAt` | `Maybe<Scalars['DateTime']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `proposedAmount` | `Maybe<Scalars['Float']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson_share` | `Maybe<RatsonShareEntityResponse>` |
| `recive_project` | `Maybe<ProjectEntityResponse>` |
| `senderconf` | `Maybe<Scalars['Boolean']['output']>` |
| `settledAt` | `Maybe<Scalars['DateTime']['output']>` |
| `settledBy` | `Maybe<Enum_Haluka_Settledby>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `site_share_contribution` | `Maybe<SiteShareContributionEntityResponse>` |
| `source_tosplit` | `Maybe<TosplitEntityResponse>` |
| `stipend_payment` | `Maybe<StipendPaymentEntityResponse>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `topUpOf` | `Maybe<HalukaEntityResponse>` |
| `topUps` | `Maybe<HalukaRelationResponseCollection>` |
| `tosplit` | `Maybe<TosplitEntityResponse>` |
| `transfer` | `Maybe<Scalars['JSON']['output']>` |
| `transferStatus` | `Maybe<Enum_Haluka_Transferstatus>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `userrecive` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `usersend` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `ushar` | `Maybe<Scalars['Boolean']['output']>` |
| `want` | `Maybe<WantEntityResponse>` |

### Hatzaa
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `perhoure` | `Maybe<Scalars['Float']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `untilwhen` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Hazbaah
| Field | Type |
|-------|------|
| `approved` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |

### I18NLocale
| Field | Type |
|-------|------|
| `code` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Issue
| Field | Type |
|-------|------|
| `clauses` | `Maybe<ClauseRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `negotiation` | `Maybe<NegotiationEntityResponse>` |
| `order` | `Maybe<Scalars['Int']['output']>` |
| `origin` | `Maybe<Enum_Issue_Origin>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `title` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Lead
| Field | Type |
|-------|------|
| `act` | `Maybe<ActEntityResponse>` |
| `activities` | `Maybe<LeadActivityRelationResponseCollection>` |
| `address` | `Maybe<Scalars['String']['output']>` |
| `anonymizedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `city` | `Maybe<Scalars['String']['output']>` |
| `consentAt` | `Maybe<Scalars['DateTime']['output']>` |
| `consentText` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currencyCode` | `Maybe<Scalars['String']['output']>` |
| `customer_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `dedupeKey` | `Maybe<Scalars['String']['output']>` |
| `details` | `Maybe<Scalars['JSON']['output']>` |
| `email` | `Maybe<Scalars['String']['output']>` |
| `estimatedValue` | `Maybe<Scalars['Float']['output']>` |
| `externalId` | `Maybe<Scalars['String']['output']>` |
| `followUpAt` | `Maybe<Scalars['DateTime']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `lastActivityAt` | `Maybe<Scalars['DateTime']['output']>` |
| `message` | `Maybe<Scalars['String']['output']>` |
| `name` | `Scalars['String']['output']` |
| `nextAction` | `Maybe<Scalars['String']['output']>` |
| `orders` | `Maybe<OrderRelationResponseCollection>` |
| `organization` | `Maybe<Scalars['String']['output']>` |
| `owner` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `pausedNote` | `Maybe<Scalars['String']['output']>` |
| `pausedReason` | `Maybe<Enum_Lead_Pausedreason>` |
| `phone` | `Maybe<Scalars['String']['output']>` |
| `previousLead` | `Maybe<LeadEntityResponse>` |
| `products` | `Maybe<MatanotRelationResponseCollection>` |
| `project` | `ProjectEntityResponse` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `source` | `Maybe<Enum_Lead_Source>` |
| `sourceKey` | `Maybe<ApiKeyEntityResponse>` |
| `sourceLabel` | `Maybe<Scalars['String']['output']>` |
| `sourceUrl` | `Maybe<Scalars['String']['output']>` |
| `status` | `Maybe<Enum_Lead_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `utm` | `Maybe<Scalars['JSON']['output']>` |
| `variant` | `Maybe<ProductVariantEntityResponse>` |

### LeadActivity
| Field | Type |
|-------|------|
| `actor` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `at` | `Maybe<Scalars['DateTime']['output']>` |
| `body` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `direction` | `Maybe<Enum_Leadactivity_Direction>` |
| `fromStatus` | `Maybe<Scalars['String']['output']>` |
| `kind` | `Enum_Leadactivity_Kind` |
| `lead` | `LeadEntityResponse` |
| `meetingId` | `Maybe<Scalars['String']['output']>` |
| `toStatus` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Maagad
| Field | Type |
|-------|------|
| `canonical_desc` | `Maybe<Scalars['String']['output']>` |
| `categories` | `Maybe<CategoryRelationResponseCollection>` |
| `chat_forum` | `Maybe<ForumEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `frequency` | `Maybe<Scalars['String']['output']>` |
| `lat` | `Maybe<Scalars['Float']['output']>` |
| `lng` | `Maybe<Scalars['Float']['output']>` |
| `members` | `Maybe<MaagadMemberRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `offers` | `Maybe<MaagadOfferRelationResponseCollection>` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `origin` | `Maybe<Enum_Maagad_Origin>` |
| `pinecone_id` | `Maybe<Scalars['String']['output']>` |
| `process` | `Maybe<PartofEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `radius` | `Maybe<Scalars['Long']['output']>` |
| `ratsons` | `Maybe<RatsonRelationResponseCollection>` |
| `scope` | `Maybe<Enum_Maagad_Scope>` |
| `status_maagad` | `Maybe<Enum_Maagad_Status_Maagad>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `vallues` | `Maybe<VallueRelationResponseCollection>` |
| `viability_hint` | `Maybe<Scalars['Int']['output']>` |

### MaagadMember
| Field | Type |
|-------|------|
| `amount_paid` | `Maybe<Scalars['Float']['output']>` |
| `atcost_ceiling` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `envelope_at_sign` | `Maybe<Scalars['Float']['output']>` |
| `joinedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `leftAt` | `Maybe<Scalars['DateTime']['output']>` |
| `maagad` | `Maybe<MaagadEntityResponse>` |
| `options` | `Maybe<Scalars['JSON']['output']>` |
| `price_window_until` | `Maybe<Scalars['DateTime']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `refund_due` | `Maybe<Scalars['Float']['output']>` |
| `sheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `signedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `signed_offer` | `Maybe<MaagadOfferEntityResponse>` |
| `sponsor` | `Maybe<Scalars['Boolean']['output']>` |
| `status_member` | `Maybe<Enum_Maagadmember_Status_Member>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `visibility` | `Maybe<Enum_Maagadmember_Visibility>` |
| `waitingSince` | `Maybe<Scalars['DateTime']['output']>` |

### MaagadOffer
| Field | Type |
|-------|------|
| `below_min_mode` | `Maybe<Enum_Maagadoffer_Below_Min_Mode>` |
| `cancellation_terms` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currency` | `Maybe<MatbeaEntityResponse>` |
| `cycle_terms` | `Maybe<Scalars['JSON']['output']>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `maagad` | `Maybe<MaagadEntityResponse>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `max_participants` | `Maybe<Scalars['Int']['output']>` |
| `min_participants` | `Maybe<Scalars['Int']['output']>` |
| `options` | `Maybe<Scalars['JSON']['output']>` |
| `price_announced` | `Maybe<Scalars['Float']['output']>` |
| `price_current` | `Maybe<Scalars['Float']['output']>` |
| `price_envelope` | `Maybe<Scalars['Float']['output']>` |
| `price_lock_at` | `Maybe<Scalars['DateTime']['output']>` |
| `price_notice_until` | `Maybe<Scalars['DateTime']['output']>` |
| `price_tiers` | `Maybe<Scalars['JSON']['output']>` |
| `proposer_project` | `Maybe<ProjectEntityResponse>` |
| `proposer_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `recurrence` | `Maybe<Enum_Maagadoffer_Recurrence>` |
| `sign_deadline` | `Maybe<Scalars['DateTime']['output']>` |
| `signed_count` | `Maybe<Scalars['Int']['output']>` |
| `signed_members` | `Maybe<MaagadMemberRelationResponseCollection>` |
| `status_offer` | `Maybe<Enum_Maagadoffer_Status_Offer>` |
| `title` | `Maybe<Scalars['String']['output']>` |
| `unit_price` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Maap
| Field | Type |
|-------|------|
| `archived` | `Scalars['Boolean']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleEnd` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleIndex` | `Maybe<Scalars['Int']['output']>` |
| `cycleStart` | `Maybe<Scalars['DateTime']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `isAcceptanceMaap` | `Maybe<Scalars['Boolean']['output']>` |
| `isSelfProposal` | `Maybe<Scalars['Boolean']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<MaapRelationResponseCollection>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `negos` | `Maybe<NegoRelationResponseCollection>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quantityDelivered` | `Maybe<Scalars['Float']['output']>` |
| `rikmash` | `Maybe<RikmashEntityResponse>` |
| `sheirut_fulfillments` | `Maybe<SheirutFulfillmentRelationResponseCollection>` |
| `sp` | `Maybe<SpEntityResponse>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `unit` | `Maybe<Enum_Maap_Unit>` |
| `unitPrice` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Machshir
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `jsoni` | `Maybe<Scalars['JSON']['output']>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Mashaabim
| Field | Type |
|-------|------|
| `bakashas` | `Maybe<BakashaRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `kindOf` | `Maybe<Enum_Mashaabim_Kindof>` |
| `linkto` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<MashaabimRelationResponseCollection>` |
| `mashabetahaliches` | `Maybe<MashabetahalichRelationResponseCollection>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `name` | `Scalars['String']['output']` |
| `negos` | `Maybe<NegoRelationResponseCollection>` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `pmashes` | `Maybe<PmashRelationResponseCollection>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratsons` | `Maybe<RatsonRelationResponseCollection>` |
| `sps` | `Maybe<SpRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |

### Mashabetahalich
| Field | Type |
|-------|------|
| `accounting` | `Maybe<Enum_Mashabetahalich_Accounting>` |
| `allowOverdelivery` | `Maybe<Scalars['Boolean']['output']>` |
| `archiveEffectiveFrom` | `Maybe<Scalars['DateTime']['output']>` |
| `archive_decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currency` | `Maybe<MatbeaEntityResponse>` |
| `cycleSize` | `Maybe<Scalars['Int']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `dormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `end` | `Maybe<Scalars['DateTime']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `finnished` | `Maybe<Scalars['Boolean']['output']>` |
| `forappruval` | `Maybe<Scalars['Boolean']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `hoursassigned` | `Maybe<Scalars['Float']['output']>` |
| `howmanyhoursalready` | `Maybe<Scalars['Float']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isStipend` | `Maybe<Scalars['Boolean']['output']>` |
| `isYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `kindOf` | `Maybe<Enum_Mashabetahalich_Kindof>` |
| `lifecycle` | `Maybe<Enum_Mashabetahalich_Lifecycle>` |
| `lowStockAt` | `Maybe<Scalars['Float']['output']>` |
| `maaps` | `Maybe<MaapRelationResponseCollection>` |
| `mashaabim` | `Maybe<MashaabimEntityResponse>` |
| `matanot_recipe_resources` | `Maybe<MatanotRecipeResourceRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `owner_project` | `Maybe<ProjectEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `pricePerUnit` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quantityAssigned` | `Maybe<Scalars['Float']['output']>` |
| `quantityConsumed` | `Maybe<Scalars['Float']['output']>` |
| `quantityDelivered` | `Maybe<Scalars['Float']['output']>` |
| `recurring` | `Maybe<Scalars['Boolean']['output']>` |
| `reservedQuantity` | `Maybe<Scalars['Float']['output']>` |
| `rikmash` | `Maybe<RikmashEntityResponse>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `status_mashab` | `Maybe<Enum_Mashabetahalich_Status_Mashab>` |
| `stipend_pledge` | `Maybe<StipendPledgeEntityResponse>` |
| `summarizeOnClose` | `Maybe<Scalars['Boolean']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `timers` | `Maybe<TimerRelationResponseCollection>` |
| `unit` | `Maybe<Enum_Mashabetahalich_Unit>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Matanot
| Field | Type |
|-------|------|
| `appruved` | `Maybe<Scalars['Boolean']['output']>` |
| `archiveEffectiveFrom` | `Maybe<Scalars['DateTime']['output']>` |
| `archive_decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `attributes` | `Maybe<Scalars['JSON']['output']>` |
| `bakashas` | `Maybe<BakashaRelationResponseCollection>` |
| `categories` | `Maybe<CategoryRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currency` | `Maybe<MatbeaEntityResponse>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `deliveryOptions` | `Maybe<Scalars['JSON']['output']>` |
| `desc` | `Maybe<Scalars['String']['output']>` |
| `discoveryKeywords` | `Maybe<Scalars['String']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `estimatedPrice` | `Maybe<Scalars['Float']['output']>` |
| `externalKey` | `Maybe<Scalars['String']['output']>` |
| `finnishDate` | `Maybe<Scalars['DateTime']['output']>` |
| `fixPrice` | `Maybe<Scalars['Boolean']['output']>` |
| `hasVariants` | `Maybe<Scalars['Boolean']['output']>` |
| `hideFromDiscovery` | `Maybe<Scalars['Boolean']['output']>` |
| `kindOf` | `Maybe<Enum_Matanot_Kindof>` |
| `lat` | `Maybe<Scalars['Float']['output']>` |
| `leadTimeHours` | `Maybe<Scalars['Int']['output']>` |
| `lifecycle` | `Maybe<Enum_Matanot_Lifecycle>` |
| `lng` | `Maybe<Scalars['Float']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<MatanotRelationResponseCollection>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `lowStockAt` | `Maybe<Scalars['Float']['output']>` |
| `marginPct` | `Maybe<Scalars['Float']['output']>` |
| `mashaabims` | `Maybe<MashaabimRelationResponseCollection>` |
| `matanot_recipe_missions` | `Maybe<MatanotRecipeMissionRelationResponseCollection>` |
| `matanot_recipe_resources` | `Maybe<MatanotRecipeResourceRelationResponseCollection>` |
| `matanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `maxOrder` | `Maybe<Scalars['Float']['output']>` |
| `maxsaleyearone` | `Maybe<Scalars['Float']['output']>` |
| `maxsaleyearsec` | `Maybe<Scalars['Float']['output']>` |
| `minOrder` | `Maybe<Scalars['Float']['output']>` |
| `minsaleyearone` | `Maybe<Scalars['Float']['output']>` |
| `minsaleyearsec` | `Maybe<Scalars['Float']['output']>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `negos` | `Maybe<NegoRelationResponseCollection>` |
| `oneForeProject` | `Maybe<Scalars['Boolean']['output']>` |
| `options` | `Maybe<ProductOptionRelationResponseCollection>` |
| `origin` | `Maybe<Enum_Matanot_Origin>` |
| `owner_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pic` | `Maybe<UploadFileEntityResponse>` |
| `pics` | `Maybe<UploadFileRelationResponseCollection>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `priceMax` | `Maybe<Scalars['Float']['output']>` |
| `priceMin` | `Maybe<Scalars['Float']['output']>` |
| `pricingMode` | `Maybe<Enum_Matanot_Pricingmode>` |
| `process` | `Maybe<PartofEntityResponse>` |
| `projectcreates` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quant` | `Maybe<Scalars['Float']['output']>` |
| `radius` | `Maybe<Scalars['Long']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `ratson_proposals` | `Maybe<RatsonProposalRelationResponseCollection>` |
| `ratsons` | `Maybe<RatsonRelationResponseCollection>` |
| `sale` | `Maybe<SaleRelationResponseCollection>` |
| `sales` | `Maybe<Scalars['Float']['output']>` |
| `sheirut_fulfillments` | `Maybe<SheirutFulfillmentRelationResponseCollection>` |
| `sheirutpends` | `Maybe<SheirutpendRelationResponseCollection>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `shopNote` | `Maybe<Scalars['String']['output']>` |
| `source_proposals` | `Maybe<RatsonRelationResponseCollection>` |
| `sp` | `Maybe<SpEntityResponse>` |
| `startDate` | `Maybe<Scalars['DateTime']['output']>` |
| `status_of_voting` | `Maybe<Enum_Matanot_Status_Of_Voting>` |
| `stockTotal` | `Maybe<Scalars['Float']['output']>` |
| `stockUnlimited` | `Maybe<Scalars['Boolean']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `unit` | `Maybe<Scalars['String']['output']>` |
| `unlimited` | `Maybe<Scalars['Boolean']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `variantAxes` | `Maybe<Scalars['JSON']['output']>` |
| `variants` | `Maybe<ProductVariantRelationResponseCollection>` |

### MatanotRecipeMission
| Field | Type |
|-------|------|
| `assignedMember` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `atCustomer` | `Maybe<Scalars['Boolean']['output']>` |
| `costShape` | `Maybe<Enum_Matanotrecipemission_Costshape>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `hoursPerUnit` | `Maybe<Scalars['Float']['output']>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `mode` | `Maybe<Enum_Matanotrecipemission_Mode>` |
| `nego` | `Maybe<NegoEntityResponse>` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `partof` | `Maybe<PartofEntityResponse>` |
| `pendm` | `Maybe<PendmEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratePerHour` | `Maybe<Scalars['Float']['output']>` |
| `stepCapacity` | `Maybe<Scalars['Int']['output']>` |
| `unitsPerProduct` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### MatanotRecipeResource
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `archivedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `assignedMember` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `atCustomer` | `Maybe<Scalars['Boolean']['output']>` |
| `costShape` | `Maybe<Enum_Matanotreciperesource_Costshape>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `kindOf` | `Maybe<Enum_Matanotreciperesource_Kindof>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `mode` | `Maybe<Enum_Matanotreciperesource_Mode>` |
| `nego` | `Maybe<NegoEntityResponse>` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `priceMode` | `Maybe<Enum_Matanotreciperesource_Pricemode>` |
| `pricePerUnit` | `Maybe<Scalars['Float']['output']>` |
| `product_variant` | `Maybe<ProductVariantEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quantityPerUnit` | `Maybe<Scalars['Float']['output']>` |
| `stepCapacity` | `Maybe<Scalars['Int']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Matanotpend
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `negos` | `Maybe<NegoRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `resolvedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `status_pend` | `Maybe<Enum_Matanotpend_Status_Pend>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |

### Matbea
| Field | Type |
|-------|------|
| `code` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `halukas` | `Maybe<HalukaRelationResponseCollection>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<MatbeaRelationResponseCollection>` |
| `mashabetahaliches` | `Maybe<MashabetahalichRelationResponseCollection>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson_proposals` | `Maybe<RatsonProposalRelationResponseCollection>` |
| `simbol` | `Maybe<Scalars['String']['output']>` |
| `stipend_payments` | `Maybe<StipendPaymentRelationResponseCollection>` |
| `stipend_pledges` | `Maybe<StipendPledgeRelationResponseCollection>` |
| `stipend_programs` | `Maybe<StipendProgramRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### MatchSuggestion
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `kind` | `Enum_Matchsuggestion_Kind` |
| `matchedOn` | `Maybe<Scalars['JSON']['output']>` |
| `notifiedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `score` | `Maybe<Scalars['Int']['output']>` |
| `source` | `Maybe<Enum_Matchsuggestion_Source>` |
| `status` | `Maybe<Enum_Matchsuggestion_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Mesimabetahalich
| Field | Type |
|-------|------|
| `activeTimer` | `Maybe<TimerEntityResponse>` |
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `admaticedai` | `Maybe<Scalars['DateTime']['output']>` |
| `archiveEffectiveFrom` | `Maybe<Scalars['DateTime']['output']>` |
| `archive_decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `baseRate` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `dates` | `Maybe<Scalars['DateTime']['output']>` |
| `decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `dormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `finiapruvals` | `Maybe<FiniapruvalRelationResponseCollection>` |
| `finnished` | `Maybe<Scalars['Boolean']['output']>` |
| `finnished_missions` | `Maybe<FinnishedMissionRelationResponseCollection>` |
| `forappruval` | `Maybe<Scalars['Boolean']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `hearotMeyuchadot` | `Maybe<Scalars['String']['output']>` |
| `hoursassinged` | `Maybe<Scalars['Float']['output']>` |
| `howmanyhoursalready` | `Maybe<Scalars['Float']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `isglobal` | `Maybe<Scalars['Boolean']['output']>` |
| `iskvua` | `Maybe<Scalars['Boolean']['output']>` |
| `lifecycle` | `Maybe<Enum_Mesimabetahalich_Lifecycle>` |
| `matanot_recipe_missions` | `Maybe<MatanotRecipeMissionRelationResponseCollection>` |
| `mission` | `Maybe<MissionEntityResponse>` |
| `monter` | `Maybe<Array<Maybe<ComponentNewMonter>>>` |
| `monters` | `Maybe<MonterRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `privatlinks` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publicklinks` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `seeders` | `Maybe<SeederRelationResponseCollection>` |
| `sheirut_fulfillments` | `Maybe<SheirutFulfillmentRelationResponseCollection>` |
| `shiftRules` | `Maybe<Scalars['JSON']['output']>` |
| `shiftRulesAt` | `Maybe<Scalars['DateTime']['output']>` |
| `shiftsMax` | `Maybe<Scalars['Int']['output']>` |
| `shiftsMin` | `Maybe<Scalars['Int']['output']>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Scalars['Int']['output']>` |
| `stipendCostShare` | `Maybe<Scalars['Float']['output']>` |
| `stipendFunder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `stipendMode` | `Maybe<Enum_Mesimabetahalich_Stipendmode>` |
| `stipendRate` | `Maybe<Scalars['Float']['output']>` |
| `stipend_pledges` | `Maybe<StipendPledgeRelationResponseCollection>` |
| `stname` | `Scalars['String']['output']` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `timegramas` | `Maybe<TimegramaRelationResponseCollection>` |
| `timer` | `Maybe<Scalars['Float']['output']>` |
| `timers` | `Maybe<TimerRelationResponseCollection>` |
| `totalHoursSaved` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `zohars` | `Maybe<ZoharRelationResponseCollection>` |

### Message
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `content` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `editHistory` | `Maybe<Array<Maybe<ComponentNewEdits>>>` |
| `fid` | `Maybe<Scalars['Int']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `guestName` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `raplyTo` | `Maybe<MessageEntityResponse>` |
| `replys` | `Maybe<MessageRelationResponseCollection>` |
| `seen` | `Maybe<Array<Maybe<ComponentNewSeen>>>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `via` | `Maybe<Enum_Message_Via>` |
| `when` | `Maybe<Scalars['DateTime']['output']>` |

### Mission
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `embedding_id` | `Maybe<Scalars['String']['output']>` |
| `finnished_missions` | `Maybe<FinnishedMissionRelationResponseCollection>` |
| `kindOf` | `Maybe<Enum_Mission_Kindof>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<MissionRelationResponseCollection>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `missionName` | `Scalars['String']['output']` |
| `mission_offers` | `Maybe<MissionOfferRelationResponseCollection>` |
| `negos` | `Maybe<NegoRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratsons` | `Maybe<RatsonRelationResponseCollection>` |
| `skills` | `Maybe<SkillRelationResponseCollection>` |
| `synonyms` | `Maybe<Scalars['JSON']['output']>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `usage_count` | `Maybe<Scalars['Int']['output']>` |
| `users_can_do` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `work_ways` | `Maybe<WorkWayRelationResponseCollection>` |

### MissionOffer
| Field | Type |
|-------|------|
| `active` | `Maybe<Scalars['Boolean']['output']>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currency` | `Maybe<MatbeaEntityResponse>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `hours` | `Maybe<Scalars['Float']['output']>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `mission` | `Maybe<MissionEntityResponse>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Mode
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `sps` | `Maybe<SpRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `yat` | `Maybe<YatEntityResponse>` |

### Monter
| Field | Type |
|-------|------|
| `ani` | `Maybe<Scalars['String']['output']>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `done` | `Maybe<Scalars['Boolean']['output']>` |
| `finish` | `Maybe<Scalars['DateTime']['output']>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `sale` | `Maybe<SaleEntityResponse>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `want` | `Maybe<WantEntityResponse>` |

### Mutation
| Field | Type |
|-------|------|
| `changePassword` | `Maybe<UsersPermissionsLoginPayload>` |
| `createAct` | `Maybe<ActEntityResponse>` |
| `createActLocalization` | `Maybe<ActEntityResponse>` |
| `createActt` | `Maybe<ActtEntityResponse>` |
| `createAiKey` | `Maybe<AiKeyEntityResponse>` |
| `createAmanaAnswer` | `Maybe<AmanaAnswerEntityResponse>` |
| `createAmanaIntention` | `Maybe<AmanaIntentionEntityResponse>` |
| `createAmanaProposal` | `Maybe<AmanaProposalEntityResponse>` |
| `createAmanaSaying` | `Maybe<AmanaSayingEntityResponse>` |
| `createAmanaSignature` | `Maybe<AmanaSignatureEntityResponse>` |
| `createAmanaText` | `Maybe<AmanaTextEntityResponse>` |
| `createAmanaVersion` | `Maybe<AmanaVersionEntityResponse>` |
| `createApiKey` | `Maybe<ApiKeyEntityResponse>` |
| `createArgument` | `Maybe<ArgumentEntityResponse>` |
| `createAsk` | `Maybe<AskEntityResponse>` |
| `createAskm` | `Maybe<AskmEntityResponse>` |
| `createAskwant` | `Maybe<AskwantEntityResponse>` |
| `createAssistantSession` | `Maybe<AssistantSessionEntityResponse>` |
| `createBakasha` | `Maybe<BakashaEntityResponse>` |
| `createCategory` | `Maybe<CategoryEntityResponse>` |
| `createCategoryLocalization` | `Maybe<CategoryEntityResponse>` |
| `createChezin` | `Maybe<ChezinEntityResponse>` |
| `createChezinLocalization` | `Maybe<ChezinEntityResponse>` |
| `createClause` | `Maybe<ClauseEntityResponse>` |
| `createConsentEvent` | `Maybe<ConsentEventEntityResponse>` |
| `createContentReport` | `Maybe<ContentReportEntityResponse>` |
| `createConventionText` | `Maybe<ConventionTextEntityResponse>` |
| `createConventionTextLocalization` | `Maybe<ConventionTextEntityResponse>` |
| `createCuntry` | `Maybe<CuntryEntityResponse>` |
| `createCuntryLocalization` | `Maybe<CuntryEntityResponse>` |
| `createDea` | `Maybe<DeaEntityResponse>` |
| `createDeal` | `Maybe<DealEntityResponse>` |
| `createDecision` | `Maybe<DecisionEntityResponse>` |
| `createDeffinition` | `Maybe<DeffinitionEntityResponse>` |
| `createDeffinitionLocalization` | `Maybe<DeffinitionEntityResponse>` |
| `createDemoRequest` | `Maybe<DemoRequestEntityResponse>` |
| `createDiscoveryPref` | `Maybe<DiscoveryPrefEntityResponse>` |
| `createEventRegistration` | `Maybe<EventRegistrationEntityResponse>` |
| `createFiltertag` | `Maybe<FiltertagEntityResponse>` |
| `createFiltertagLocalization` | `Maybe<FiltertagEntityResponse>` |
| `createFiniapruval` | `Maybe<FiniapruvalEntityResponse>` |
| `createFinnishedMission` | `Maybe<FinnishedMissionEntityResponse>` |
| `createFinnishedMissionLocalization` | `Maybe<FinnishedMissionEntityResponse>` |
| `createForum` | `Maybe<ForumEntityResponse>` |
| `createForumLastSeen` | `Maybe<ForumLastSeenEntityResponse>` |
| `createFulfillmentStep` | `Maybe<FulfillmentStepEntityResponse>` |
| `createFxRate` | `Maybe<FxRateEntityResponse>` |
| `createGrowthProspect` | `Maybe<GrowthProspectEntityResponse>` |
| `createHaamada` | `Maybe<HaamadaEntityResponse>` |
| `createHaamadapruv` | `Maybe<HaamadapruvEntityResponse>` |
| `createHaluka` | `Maybe<HalukaEntityResponse>` |
| `createHalukaLocalization` | `Maybe<HalukaEntityResponse>` |
| `createHatzaa` | `Maybe<HatzaaEntityResponse>` |
| `createHazbaah` | `Maybe<HazbaahEntityResponse>` |
| `createIssue` | `Maybe<IssueEntityResponse>` |
| `createLead` | `Maybe<LeadEntityResponse>` |
| `createLeadActivity` | `Maybe<LeadActivityEntityResponse>` |
| `createMaagad` | `Maybe<MaagadEntityResponse>` |
| `createMaagadMember` | `Maybe<MaagadMemberEntityResponse>` |
| `createMaagadOffer` | `Maybe<MaagadOfferEntityResponse>` |
| `createMaap` | `Maybe<MaapEntityResponse>` |
| `createMaapLocalization` | `Maybe<MaapEntityResponse>` |
| `createMachshir` | `Maybe<MachshirEntityResponse>` |
| `createMashaabim` | `Maybe<MashaabimEntityResponse>` |
| `createMashaabimLocalization` | `Maybe<MashaabimEntityResponse>` |
| `createMashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `createMatanot` | `Maybe<MatanotEntityResponse>` |
| `createMatanotLocalization` | `Maybe<MatanotEntityResponse>` |
| `createMatanotRecipeMission` | `Maybe<MatanotRecipeMissionEntityResponse>` |
| `createMatanotRecipeResource` | `Maybe<MatanotRecipeResourceEntityResponse>` |
| `createMatanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `createMatbea` | `Maybe<MatbeaEntityResponse>` |
| `createMatbeaLocalization` | `Maybe<MatbeaEntityResponse>` |
| `createMatchSuggestion` | `Maybe<MatchSuggestionEntityResponse>` |
| `createMesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `createMessage` | `Maybe<MessageEntityResponse>` |
| `createMission` | `Maybe<MissionEntityResponse>` |
| `createMissionLocalization` | `Maybe<MissionEntityResponse>` |
| `createMissionOffer` | `Maybe<MissionOfferEntityResponse>` |
| `createMode` | `Maybe<ModeEntityResponse>` |
| `createMonter` | `Maybe<MonterEntityResponse>` |
| `createNego` | `Maybe<NegoEntityResponse>` |
| `createNegoMash` | `Maybe<NegoMashEntityResponse>` |
| `createNegopendmission` | `Maybe<NegopendmissionEntityResponse>` |
| `createNegotiation` | `Maybe<NegotiationEntityResponse>` |
| `createNoticeDismissal` | `Maybe<NoticeDismissalEntityResponse>` |
| `createNoticePref` | `Maybe<NoticePrefEntityResponse>` |
| `createOpenMashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `createOpenMashaabimLocalization` | `Maybe<OpenMashaabimEntityResponse>` |
| `createOpenMission` | `Maybe<OpenMissionEntityResponse>` |
| `createOpenMissionLocalization` | `Maybe<OpenMissionEntityResponse>` |
| `createOpportunity` | `Maybe<OpportunityEntityResponse>` |
| `createOrder` | `Maybe<OrderEntityResponse>` |
| `createOrderLine` | `Maybe<OrderLineEntityResponse>` |
| `createOutreach` | `Maybe<OutreachEntityResponse>` |
| `createPartof` | `Maybe<PartofEntityResponse>` |
| `createPendm` | `Maybe<PendmEntityResponse>` |
| `createPgisha` | `Maybe<PgishaEntityResponse>` |
| `createPgishaLocalization` | `Maybe<PgishaEntityResponse>` |
| `createPgishauser` | `Maybe<PgishauserEntityResponse>` |
| `createPgishauserpend` | `Maybe<PgishauserpendEntityResponse>` |
| `createPledge` | `Maybe<PledgeEntityResponse>` |
| `createPlugin` | `Maybe<PluginEntityResponse>` |
| `createPluginInstall` | `Maybe<PluginInstallEntityResponse>` |
| `createPluginRecord` | `Maybe<PluginRecordEntityResponse>` |
| `createPmash` | `Maybe<PmashEntityResponse>` |
| `createPosition` | `Maybe<PositionEntityResponse>` |
| `createPricePoint` | `Maybe<PricePointEntityResponse>` |
| `createProductOption` | `Maybe<ProductOptionEntityResponse>` |
| `createProductOptionLocalization` | `Maybe<ProductOptionEntityResponse>` |
| `createProductVariant` | `Maybe<ProductVariantEntityResponse>` |
| `createProject` | `Maybe<ProjectEntityResponse>` |
| `createProjectLocalization` | `Maybe<ProjectEntityResponse>` |
| `createProjectPlanBoard` | `Maybe<ProjectPlanBoardEntityResponse>` |
| `createProjectPlanItem` | `Maybe<ProjectPlanItemEntityResponse>` |
| `createProjectRepo` | `Maybe<ProjectRepoEntityResponse>` |
| `createPromotion` | `Maybe<PromotionEntityResponse>` |
| `createProviderProfile` | `Maybe<ProviderProfileEntityResponse>` |
| `createRatson` | `Maybe<RatsonEntityResponse>` |
| `createRatsonLocalization` | `Maybe<RatsonEntityResponse>` |
| `createRatsonMatchJob` | `Maybe<RatsonMatchJobEntityResponse>` |
| `createRatsonProposal` | `Maybe<RatsonProposalEntityResponse>` |
| `createRatsonShare` | `Maybe<RatsonShareEntityResponse>` |
| `createResourceBooking` | `Maybe<ResourceBookingEntityResponse>` |
| `createRichtext` | `Maybe<RichtextEntityResponse>` |
| `createRichtextLocalization` | `Maybe<RichtextEntityResponse>` |
| `createRikmaEvent` | `Maybe<RikmaEventEntityResponse>` |
| `createRikmaStake` | `Maybe<RikmaStakeEntityResponse>` |
| `createRikmash` | `Maybe<RikmashEntityResponse>` |
| `createRosterPeriod` | `Maybe<RosterPeriodEntityResponse>` |
| `createSale` | `Maybe<SaleEntityResponse>` |
| `createSealedEnvelope` | `Maybe<SealedEnvelopeEntityResponse>` |
| `createSeeder` | `Maybe<SeederEntityResponse>` |
| `createSheirut` | `Maybe<SheirutEntityResponse>` |
| `createSheirutFulfillment` | `Maybe<SheirutFulfillmentEntityResponse>` |
| `createSheirutLocalization` | `Maybe<SheirutEntityResponse>` |
| `createSheirutnego` | `Maybe<SheirutnegoEntityResponse>` |
| `createSheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `createSheirutpendLocalization` | `Maybe<SheirutpendEntityResponse>` |
| `createShift` | `Maybe<ShiftEntityResponse>` |
| `createShiftAssignment` | `Maybe<ShiftAssignmentEntityResponse>` |
| `createShiftAvailability` | `Maybe<ShiftAvailabilityEntityResponse>` |
| `createShiftPlan` | `Maybe<ShiftPlanEntityResponse>` |
| `createSidur` | `Maybe<SidurEntityResponse>` |
| `createSiteReport` | `Maybe<SiteReportEntityResponse>` |
| `createSiteShareContribution` | `Maybe<SiteShareContributionEntityResponse>` |
| `createSkill` | `Maybe<SkillEntityResponse>` |
| `createSkillLocalization` | `Maybe<SkillEntityResponse>` |
| `createSolution` | `Maybe<SolutionEntityResponse>` |
| `createSp` | `Maybe<SpEntityResponse>` |
| `createSpLocalization` | `Maybe<SpEntityResponse>` |
| `createSpaceDoc` | `Maybe<SpaceDocEntityResponse>` |
| `createStipendPayment` | `Maybe<StipendPaymentEntityResponse>` |
| `createStipendPledge` | `Maybe<StipendPledgeEntityResponse>` |
| `createStipendProgram` | `Maybe<StipendProgramEntityResponse>` |
| `createTafkidim` | `Maybe<TafkidimEntityResponse>` |
| `createTafkidimLocalization` | `Maybe<TafkidimEntityResponse>` |
| `createTextTranslation` | `Maybe<TextTranslationEntityResponse>` |
| `createTikunolam` | `Maybe<TikunolamEntityResponse>` |
| `createTikunolamLocalization` | `Maybe<TikunolamEntityResponse>` |
| `createTimegrama` | `Maybe<TimegramaEntityResponse>` |
| `createTimer` | `Maybe<TimerEntityResponse>` |
| `createTimerLocalization` | `Maybe<TimerEntityResponse>` |
| `createTosplit` | `Maybe<TosplitEntityResponse>` |
| `createTosplitLocalization` | `Maybe<TosplitEntityResponse>` |
| `createTranslate` | `Maybe<TranslateEntityResponse>` |
| `createUploadFile` | `Maybe<UploadFileEntityResponse>` |
| `createUploadFolder` | `Maybe<UploadFolderEntityResponse>` |
| `createUserKey` | `Maybe<UserKeyEntityResponse>` |
| `createUsersPermissionsRole` | `Maybe<UsersPermissionsCreateRolePayload>` |
| `createUsersPermissionsUser` | `UsersPermissionsUserEntityResponse` |
| `createVallue` | `Maybe<VallueEntityResponse>` |
| `createVallueLocalization` | `Maybe<VallueEntityResponse>` |
| `createVote` | `Maybe<VoteEntityResponse>` |
| `createWant` | `Maybe<WantEntityResponse>` |
| `createWantLocalization` | `Maybe<WantEntityResponse>` |
| `createWelcomTop` | `Maybe<WelcomTopEntityResponse>` |
| `createWhatandwhyLocalization` | `Maybe<WhatandwhyEntityResponse>` |
| `createWorkWay` | `Maybe<WorkWayEntityResponse>` |
| `createWorkWayLocalization` | `Maybe<WorkWayEntityResponse>` |
| `createYat` | `Maybe<YatEntityResponse>` |
| `createZohar` | `Maybe<ZoharEntityResponse>` |
| `deleteAct` | `Maybe<ActEntityResponse>` |
| `deleteActt` | `Maybe<ActtEntityResponse>` |
| `deleteAiKey` | `Maybe<AiKeyEntityResponse>` |
| `deleteAmanaAnswer` | `Maybe<AmanaAnswerEntityResponse>` |
| `deleteAmanaIntention` | `Maybe<AmanaIntentionEntityResponse>` |
| `deleteAmanaProposal` | `Maybe<AmanaProposalEntityResponse>` |
| `deleteAmanaSaying` | `Maybe<AmanaSayingEntityResponse>` |
| `deleteAmanaSignature` | `Maybe<AmanaSignatureEntityResponse>` |
| `deleteAmanaText` | `Maybe<AmanaTextEntityResponse>` |
| `deleteAmanaVersion` | `Maybe<AmanaVersionEntityResponse>` |
| `deleteApiKey` | `Maybe<ApiKeyEntityResponse>` |
| `deleteArgument` | `Maybe<ArgumentEntityResponse>` |
| `deleteAsk` | `Maybe<AskEntityResponse>` |
| `deleteAskm` | `Maybe<AskmEntityResponse>` |
| `deleteAskwant` | `Maybe<AskwantEntityResponse>` |
| `deleteAssistantSession` | `Maybe<AssistantSessionEntityResponse>` |
| `deleteBakasha` | `Maybe<BakashaEntityResponse>` |
| `deleteCategory` | `Maybe<CategoryEntityResponse>` |
| `deleteChezin` | `Maybe<ChezinEntityResponse>` |
| `deleteClause` | `Maybe<ClauseEntityResponse>` |
| `deleteConsentEvent` | `Maybe<ConsentEventEntityResponse>` |
| `deleteContentReport` | `Maybe<ContentReportEntityResponse>` |
| `deleteConventionText` | `Maybe<ConventionTextEntityResponse>` |
| `deleteCuntry` | `Maybe<CuntryEntityResponse>` |
| `deleteDea` | `Maybe<DeaEntityResponse>` |
| `deleteDeal` | `Maybe<DealEntityResponse>` |
| `deleteDecision` | `Maybe<DecisionEntityResponse>` |
| `deleteDeffinition` | `Maybe<DeffinitionEntityResponse>` |
| `deleteDemoRequest` | `Maybe<DemoRequestEntityResponse>` |
| `deleteDiscoveryPref` | `Maybe<DiscoveryPrefEntityResponse>` |
| `deleteEventRegistration` | `Maybe<EventRegistrationEntityResponse>` |
| `deleteFiltertag` | `Maybe<FiltertagEntityResponse>` |
| `deleteFiniapruval` | `Maybe<FiniapruvalEntityResponse>` |
| `deleteFinnishedMission` | `Maybe<FinnishedMissionEntityResponse>` |
| `deleteForum` | `Maybe<ForumEntityResponse>` |
| `deleteForumLastSeen` | `Maybe<ForumLastSeenEntityResponse>` |
| `deleteFulfillmentStep` | `Maybe<FulfillmentStepEntityResponse>` |
| `deleteFxRate` | `Maybe<FxRateEntityResponse>` |
| `deleteGrowthProspect` | `Maybe<GrowthProspectEntityResponse>` |
| `deleteHaamada` | `Maybe<HaamadaEntityResponse>` |
| `deleteHaamadapruv` | `Maybe<HaamadapruvEntityResponse>` |
| `deleteHaluka` | `Maybe<HalukaEntityResponse>` |
| `deleteHatzaa` | `Maybe<HatzaaEntityResponse>` |
| `deleteHazbaah` | `Maybe<HazbaahEntityResponse>` |
| `deleteIssue` | `Maybe<IssueEntityResponse>` |
| `deleteLead` | `Maybe<LeadEntityResponse>` |
| `deleteLeadActivity` | `Maybe<LeadActivityEntityResponse>` |
| `deleteMaagad` | `Maybe<MaagadEntityResponse>` |
| `deleteMaagadMember` | `Maybe<MaagadMemberEntityResponse>` |
| `deleteMaagadOffer` | `Maybe<MaagadOfferEntityResponse>` |
| `deleteMaap` | `Maybe<MaapEntityResponse>` |
| `deleteMachshir` | `Maybe<MachshirEntityResponse>` |
| `deleteMashaabim` | `Maybe<MashaabimEntityResponse>` |
| `deleteMashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `deleteMatanot` | `Maybe<MatanotEntityResponse>` |
| `deleteMatanotRecipeMission` | `Maybe<MatanotRecipeMissionEntityResponse>` |
| `deleteMatanotRecipeResource` | `Maybe<MatanotRecipeResourceEntityResponse>` |
| `deleteMatanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `deleteMatbea` | `Maybe<MatbeaEntityResponse>` |
| `deleteMatchSuggestion` | `Maybe<MatchSuggestionEntityResponse>` |
| `deleteMesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `deleteMessage` | `Maybe<MessageEntityResponse>` |
| `deleteMission` | `Maybe<MissionEntityResponse>` |
| `deleteMissionOffer` | `Maybe<MissionOfferEntityResponse>` |
| `deleteMode` | `Maybe<ModeEntityResponse>` |
| `deleteMonter` | `Maybe<MonterEntityResponse>` |
| `deleteNego` | `Maybe<NegoEntityResponse>` |
| `deleteNegoMash` | `Maybe<NegoMashEntityResponse>` |
| `deleteNegopendmission` | `Maybe<NegopendmissionEntityResponse>` |
| `deleteNegotiation` | `Maybe<NegotiationEntityResponse>` |
| `deleteNoticeDismissal` | `Maybe<NoticeDismissalEntityResponse>` |
| `deleteNoticePref` | `Maybe<NoticePrefEntityResponse>` |
| `deleteOpenMashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `deleteOpenMission` | `Maybe<OpenMissionEntityResponse>` |
| `deleteOpportunity` | `Maybe<OpportunityEntityResponse>` |
| `deleteOrder` | `Maybe<OrderEntityResponse>` |
| `deleteOrderLine` | `Maybe<OrderLineEntityResponse>` |
| `deleteOutreach` | `Maybe<OutreachEntityResponse>` |
| `deletePartof` | `Maybe<PartofEntityResponse>` |
| `deletePendm` | `Maybe<PendmEntityResponse>` |
| `deletePgisha` | `Maybe<PgishaEntityResponse>` |
| `deletePgishauser` | `Maybe<PgishauserEntityResponse>` |
| `deletePgishauserpend` | `Maybe<PgishauserpendEntityResponse>` |
| `deletePledge` | `Maybe<PledgeEntityResponse>` |
| `deletePlugin` | `Maybe<PluginEntityResponse>` |
| `deletePluginInstall` | `Maybe<PluginInstallEntityResponse>` |
| `deletePluginRecord` | `Maybe<PluginRecordEntityResponse>` |
| `deletePmash` | `Maybe<PmashEntityResponse>` |
| `deletePosition` | `Maybe<PositionEntityResponse>` |
| `deletePricePoint` | `Maybe<PricePointEntityResponse>` |
| `deleteProductOption` | `Maybe<ProductOptionEntityResponse>` |
| `deleteProductVariant` | `Maybe<ProductVariantEntityResponse>` |
| `deleteProject` | `Maybe<ProjectEntityResponse>` |
| `deleteProjectPlanBoard` | `Maybe<ProjectPlanBoardEntityResponse>` |
| `deleteProjectPlanItem` | `Maybe<ProjectPlanItemEntityResponse>` |
| `deleteProjectRepo` | `Maybe<ProjectRepoEntityResponse>` |
| `deletePromotion` | `Maybe<PromotionEntityResponse>` |
| `deleteProviderProfile` | `Maybe<ProviderProfileEntityResponse>` |
| `deleteRatson` | `Maybe<RatsonEntityResponse>` |
| `deleteRatsonMatchJob` | `Maybe<RatsonMatchJobEntityResponse>` |
| `deleteRatsonProposal` | `Maybe<RatsonProposalEntityResponse>` |
| `deleteRatsonShare` | `Maybe<RatsonShareEntityResponse>` |
| `deleteResourceBooking` | `Maybe<ResourceBookingEntityResponse>` |
| `deleteRichtext` | `Maybe<RichtextEntityResponse>` |
| `deleteRikmaEvent` | `Maybe<RikmaEventEntityResponse>` |
| `deleteRikmaStake` | `Maybe<RikmaStakeEntityResponse>` |
| `deleteRikmash` | `Maybe<RikmashEntityResponse>` |
| `deleteRosterPeriod` | `Maybe<RosterPeriodEntityResponse>` |
| `deleteSale` | `Maybe<SaleEntityResponse>` |
| `deleteSealedEnvelope` | `Maybe<SealedEnvelopeEntityResponse>` |
| `deleteSeeder` | `Maybe<SeederEntityResponse>` |
| `deleteSheirut` | `Maybe<SheirutEntityResponse>` |
| `deleteSheirutFulfillment` | `Maybe<SheirutFulfillmentEntityResponse>` |
| `deleteSheirutnego` | `Maybe<SheirutnegoEntityResponse>` |
| `deleteSheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `deleteShift` | `Maybe<ShiftEntityResponse>` |
| `deleteShiftAssignment` | `Maybe<ShiftAssignmentEntityResponse>` |
| `deleteShiftAvailability` | `Maybe<ShiftAvailabilityEntityResponse>` |
| `deleteShiftPlan` | `Maybe<ShiftPlanEntityResponse>` |
| `deleteSidur` | `Maybe<SidurEntityResponse>` |
| `deleteSiteReport` | `Maybe<SiteReportEntityResponse>` |
| `deleteSiteShareContribution` | `Maybe<SiteShareContributionEntityResponse>` |
| `deleteSkill` | `Maybe<SkillEntityResponse>` |
| `deleteSolution` | `Maybe<SolutionEntityResponse>` |
| `deleteSp` | `Maybe<SpEntityResponse>` |
| `deleteSpaceDoc` | `Maybe<SpaceDocEntityResponse>` |
| `deleteStipendPayment` | `Maybe<StipendPaymentEntityResponse>` |
| `deleteStipendPledge` | `Maybe<StipendPledgeEntityResponse>` |
| `deleteStipendProgram` | `Maybe<StipendProgramEntityResponse>` |
| `deleteTafkidim` | `Maybe<TafkidimEntityResponse>` |
| `deleteTextTranslation` | `Maybe<TextTranslationEntityResponse>` |
| `deleteTikunolam` | `Maybe<TikunolamEntityResponse>` |
| `deleteTimegrama` | `Maybe<TimegramaEntityResponse>` |
| `deleteTimer` | `Maybe<TimerEntityResponse>` |
| `deleteTosplit` | `Maybe<TosplitEntityResponse>` |
| `deleteTranslate` | `Maybe<TranslateEntityResponse>` |
| `deleteUploadFile` | `Maybe<UploadFileEntityResponse>` |
| `deleteUploadFolder` | `Maybe<UploadFolderEntityResponse>` |
| `deleteUserKey` | `Maybe<UserKeyEntityResponse>` |
| `deleteUsersPermissionsRole` | `Maybe<UsersPermissionsDeleteRolePayload>` |
| `deleteUsersPermissionsUser` | `UsersPermissionsUserEntityResponse` |
| `deleteVallue` | `Maybe<VallueEntityResponse>` |
| `deleteVote` | `Maybe<VoteEntityResponse>` |
| `deleteWant` | `Maybe<WantEntityResponse>` |
| `deleteWelcomTop` | `Maybe<WelcomTopEntityResponse>` |
| `deleteWhatandwhy` | `Maybe<WhatandwhyEntityResponse>` |
| `deleteWorkWay` | `Maybe<WorkWayEntityResponse>` |
| `deleteYat` | `Maybe<YatEntityResponse>` |
| `deleteZohar` | `Maybe<ZoharEntityResponse>` |
| `emailConfirmation` | `Maybe<UsersPermissionsLoginPayload>` |
| `forgotPassword` | `Maybe<UsersPermissionsPasswordPayload>` |
| `login` | `UsersPermissionsLoginPayload` |
| `multipleUpload` | `Array<Maybe<UploadFileEntityResponse>>` |
| `register` | `UsersPermissionsLoginPayload` |
| `removeFile` | `Maybe<UploadFileEntityResponse>` |
| `resetPassword` | `Maybe<UsersPermissionsLoginPayload>` |
| `updateAct` | `Maybe<ActEntityResponse>` |
| `updateActt` | `Maybe<ActtEntityResponse>` |
| `updateAiKey` | `Maybe<AiKeyEntityResponse>` |
| `updateAmanaAnswer` | `Maybe<AmanaAnswerEntityResponse>` |
| `updateAmanaIntention` | `Maybe<AmanaIntentionEntityResponse>` |
| `updateAmanaProposal` | `Maybe<AmanaProposalEntityResponse>` |
| `updateAmanaSaying` | `Maybe<AmanaSayingEntityResponse>` |
| `updateAmanaSignature` | `Maybe<AmanaSignatureEntityResponse>` |
| `updateAmanaText` | `Maybe<AmanaTextEntityResponse>` |
| `updateAmanaVersion` | `Maybe<AmanaVersionEntityResponse>` |
| `updateApiKey` | `Maybe<ApiKeyEntityResponse>` |
| `updateArgument` | `Maybe<ArgumentEntityResponse>` |
| `updateAsk` | `Maybe<AskEntityResponse>` |
| `updateAskm` | `Maybe<AskmEntityResponse>` |
| `updateAskwant` | `Maybe<AskwantEntityResponse>` |
| `updateAssistantSession` | `Maybe<AssistantSessionEntityResponse>` |
| `updateBakasha` | `Maybe<BakashaEntityResponse>` |
| `updateCategory` | `Maybe<CategoryEntityResponse>` |
| `updateChezin` | `Maybe<ChezinEntityResponse>` |
| `updateClause` | `Maybe<ClauseEntityResponse>` |
| `updateConsentEvent` | `Maybe<ConsentEventEntityResponse>` |
| `updateContentReport` | `Maybe<ContentReportEntityResponse>` |
| `updateConventionText` | `Maybe<ConventionTextEntityResponse>` |
| `updateCuntry` | `Maybe<CuntryEntityResponse>` |
| `updateDea` | `Maybe<DeaEntityResponse>` |
| `updateDeal` | `Maybe<DealEntityResponse>` |
| `updateDecision` | `Maybe<DecisionEntityResponse>` |
| `updateDeffinition` | `Maybe<DeffinitionEntityResponse>` |
| `updateDemoRequest` | `Maybe<DemoRequestEntityResponse>` |
| `updateDiscoveryPref` | `Maybe<DiscoveryPrefEntityResponse>` |
| `updateEventRegistration` | `Maybe<EventRegistrationEntityResponse>` |
| `updateFileInfo` | `UploadFileEntityResponse` |
| `updateFiltertag` | `Maybe<FiltertagEntityResponse>` |
| `updateFiniapruval` | `Maybe<FiniapruvalEntityResponse>` |
| `updateFinnishedMission` | `Maybe<FinnishedMissionEntityResponse>` |
| `updateForum` | `Maybe<ForumEntityResponse>` |
| `updateForumLastSeen` | `Maybe<ForumLastSeenEntityResponse>` |
| `updateFulfillmentStep` | `Maybe<FulfillmentStepEntityResponse>` |
| `updateFxRate` | `Maybe<FxRateEntityResponse>` |
| `updateGrowthProspect` | `Maybe<GrowthProspectEntityResponse>` |
| `updateHaamada` | `Maybe<HaamadaEntityResponse>` |
| `updateHaamadapruv` | `Maybe<HaamadapruvEntityResponse>` |
| `updateHaluka` | `Maybe<HalukaEntityResponse>` |
| `updateHatzaa` | `Maybe<HatzaaEntityResponse>` |
| `updateHazbaah` | `Maybe<HazbaahEntityResponse>` |
| `updateIssue` | `Maybe<IssueEntityResponse>` |
| `updateLead` | `Maybe<LeadEntityResponse>` |
| `updateLeadActivity` | `Maybe<LeadActivityEntityResponse>` |
| `updateMaagad` | `Maybe<MaagadEntityResponse>` |
| `updateMaagadMember` | `Maybe<MaagadMemberEntityResponse>` |
| `updateMaagadOffer` | `Maybe<MaagadOfferEntityResponse>` |
| `updateMaap` | `Maybe<MaapEntityResponse>` |
| `updateMachshir` | `Maybe<MachshirEntityResponse>` |
| `updateMashaabim` | `Maybe<MashaabimEntityResponse>` |
| `updateMashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `updateMatanot` | `Maybe<MatanotEntityResponse>` |
| `updateMatanotRecipeMission` | `Maybe<MatanotRecipeMissionEntityResponse>` |
| `updateMatanotRecipeResource` | `Maybe<MatanotRecipeResourceEntityResponse>` |
| `updateMatanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `updateMatbea` | `Maybe<MatbeaEntityResponse>` |
| `updateMatchSuggestion` | `Maybe<MatchSuggestionEntityResponse>` |
| `updateMesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `updateMessage` | `Maybe<MessageEntityResponse>` |
| `updateMission` | `Maybe<MissionEntityResponse>` |
| `updateMissionOffer` | `Maybe<MissionOfferEntityResponse>` |
| `updateMode` | `Maybe<ModeEntityResponse>` |
| `updateMonter` | `Maybe<MonterEntityResponse>` |
| `updateNego` | `Maybe<NegoEntityResponse>` |
| `updateNegoMash` | `Maybe<NegoMashEntityResponse>` |
| `updateNegopendmission` | `Maybe<NegopendmissionEntityResponse>` |
| `updateNegotiation` | `Maybe<NegotiationEntityResponse>` |
| `updateNoticeDismissal` | `Maybe<NoticeDismissalEntityResponse>` |
| `updateNoticePref` | `Maybe<NoticePrefEntityResponse>` |
| `updateOpenMashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `updateOpenMission` | `Maybe<OpenMissionEntityResponse>` |
| `updateOpportunity` | `Maybe<OpportunityEntityResponse>` |
| `updateOrder` | `Maybe<OrderEntityResponse>` |
| `updateOrderLine` | `Maybe<OrderLineEntityResponse>` |
| `updateOutreach` | `Maybe<OutreachEntityResponse>` |
| `updatePartof` | `Maybe<PartofEntityResponse>` |
| `updatePendm` | `Maybe<PendmEntityResponse>` |
| `updatePgisha` | `Maybe<PgishaEntityResponse>` |
| `updatePgishauser` | `Maybe<PgishauserEntityResponse>` |
| `updatePgishauserpend` | `Maybe<PgishauserpendEntityResponse>` |
| `updatePledge` | `Maybe<PledgeEntityResponse>` |
| `updatePlugin` | `Maybe<PluginEntityResponse>` |
| `updatePluginInstall` | `Maybe<PluginInstallEntityResponse>` |
| `updatePluginRecord` | `Maybe<PluginRecordEntityResponse>` |
| `updatePmash` | `Maybe<PmashEntityResponse>` |
| `updatePosition` | `Maybe<PositionEntityResponse>` |
| `updatePricePoint` | `Maybe<PricePointEntityResponse>` |
| `updateProductOption` | `Maybe<ProductOptionEntityResponse>` |
| `updateProductVariant` | `Maybe<ProductVariantEntityResponse>` |
| `updateProject` | `Maybe<ProjectEntityResponse>` |
| `updateProjectPlanBoard` | `Maybe<ProjectPlanBoardEntityResponse>` |
| `updateProjectPlanItem` | `Maybe<ProjectPlanItemEntityResponse>` |
| `updateProjectRepo` | `Maybe<ProjectRepoEntityResponse>` |
| `updatePromotion` | `Maybe<PromotionEntityResponse>` |
| `updateProviderProfile` | `Maybe<ProviderProfileEntityResponse>` |
| `updateRatson` | `Maybe<RatsonEntityResponse>` |
| `updateRatsonMatchJob` | `Maybe<RatsonMatchJobEntityResponse>` |
| `updateRatsonProposal` | `Maybe<RatsonProposalEntityResponse>` |
| `updateRatsonShare` | `Maybe<RatsonShareEntityResponse>` |
| `updateResourceBooking` | `Maybe<ResourceBookingEntityResponse>` |
| `updateRichtext` | `Maybe<RichtextEntityResponse>` |
| `updateRikmaEvent` | `Maybe<RikmaEventEntityResponse>` |
| `updateRikmaStake` | `Maybe<RikmaStakeEntityResponse>` |
| `updateRikmash` | `Maybe<RikmashEntityResponse>` |
| `updateRosterPeriod` | `Maybe<RosterPeriodEntityResponse>` |
| `updateSale` | `Maybe<SaleEntityResponse>` |
| `updateSealedEnvelope` | `Maybe<SealedEnvelopeEntityResponse>` |
| `updateSeeder` | `Maybe<SeederEntityResponse>` |
| `updateSheirut` | `Maybe<SheirutEntityResponse>` |
| `updateSheirutFulfillment` | `Maybe<SheirutFulfillmentEntityResponse>` |
| `updateSheirutnego` | `Maybe<SheirutnegoEntityResponse>` |
| `updateSheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `updateShift` | `Maybe<ShiftEntityResponse>` |
| `updateShiftAssignment` | `Maybe<ShiftAssignmentEntityResponse>` |
| `updateShiftAvailability` | `Maybe<ShiftAvailabilityEntityResponse>` |
| `updateShiftPlan` | `Maybe<ShiftPlanEntityResponse>` |
| `updateSidur` | `Maybe<SidurEntityResponse>` |
| `updateSiteReport` | `Maybe<SiteReportEntityResponse>` |
| `updateSiteShareContribution` | `Maybe<SiteShareContributionEntityResponse>` |
| `updateSkill` | `Maybe<SkillEntityResponse>` |
| `updateSolution` | `Maybe<SolutionEntityResponse>` |
| `updateSp` | `Maybe<SpEntityResponse>` |
| `updateSpaceDoc` | `Maybe<SpaceDocEntityResponse>` |
| `updateStipendPayment` | `Maybe<StipendPaymentEntityResponse>` |
| `updateStipendPledge` | `Maybe<StipendPledgeEntityResponse>` |
| `updateStipendProgram` | `Maybe<StipendProgramEntityResponse>` |
| `updateTafkidim` | `Maybe<TafkidimEntityResponse>` |
| `updateTextTranslation` | `Maybe<TextTranslationEntityResponse>` |
| `updateTikunolam` | `Maybe<TikunolamEntityResponse>` |
| `updateTimegrama` | `Maybe<TimegramaEntityResponse>` |
| `updateTimer` | `Maybe<TimerEntityResponse>` |
| `updateTosplit` | `Maybe<TosplitEntityResponse>` |
| `updateTranslate` | `Maybe<TranslateEntityResponse>` |
| `updateUploadFile` | `Maybe<UploadFileEntityResponse>` |
| `updateUploadFolder` | `Maybe<UploadFolderEntityResponse>` |
| `updateUserKey` | `Maybe<UserKeyEntityResponse>` |
| `updateUsersPermissionsRole` | `Maybe<UsersPermissionsUpdateRolePayload>` |
| `updateUsersPermissionsUser` | `UsersPermissionsUserEntityResponse` |
| `updateVallue` | `Maybe<VallueEntityResponse>` |
| `updateVote` | `Maybe<VoteEntityResponse>` |
| `updateWant` | `Maybe<WantEntityResponse>` |
| `updateWelcomTop` | `Maybe<WelcomTopEntityResponse>` |
| `updateWhatandwhy` | `Maybe<WhatandwhyEntityResponse>` |
| `updateWorkWay` | `Maybe<WorkWayEntityResponse>` |
| `updateYat` | `Maybe<YatEntityResponse>` |
| `updateZohar` | `Maybe<ZoharEntityResponse>` |
| `upload` | `UploadFileEntityResponse` |

### Nego
| Field | Type |
|-------|------|
| `acceptedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `des` | `Maybe<Scalars['JSON']['output']>` |
| `fixprice` | `Maybe<Scalars['Boolean']['output']>` |
| `kindOf` | `Maybe<Enum_Nego_Kindof>` |
| `location` | `Maybe<Array<Maybe<ComponentNewLocation>>>` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `mashaabims` | `Maybe<MashaabimRelationResponseCollection>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `matanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `proposedHours` | `Maybe<Scalars['Float']['output']>` |
| `proposedPrice` | `Maybe<Scalars['Float']['output']>` |
| `proposedQuantity` | `Maybe<Scalars['Float']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quant` | `Maybe<Scalars['Float']['output']>` |
| `ratson_proposal` | `Maybe<RatsonProposalEntityResponse>` |
| `recipeMission` | `Maybe<MatanotRecipeMissionRelationResponseCollection>` |
| `recipeResource` | `Maybe<MatanotRecipeResourceRelationResponseCollection>` |
| `rejectedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |

### NegoMash
| Field | Type |
|-------|------|
| `askm` | `Maybe<AskmEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleSize` | `Maybe<Scalars['Int']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `easy` | `Maybe<Scalars['Float']['output']>` |
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `isOriginal` | `Maybe<Scalars['Boolean']['output']>` |
| `kindOf` | `Maybe<Enum_Negomash_Kindof>` |
| `linkto` | `Maybe<Scalars['String']['output']>` |
| `location` | `Maybe<Array<Maybe<ComponentNewLocation>>>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `ordern` | `Maybe<Scalars['Int']['output']>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `proposedBy` | `Maybe<Enum_Negomash_Proposedby>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `recurring` | `Maybe<Scalars['Boolean']['output']>` |
| `spnot` | `Maybe<Scalars['String']['output']>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualedf` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Enum_Negomash_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Negopendmission
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `ask` | `Maybe<AskEntityResponse>` |
| `baseRate` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `date` | `Maybe<Scalars['DateTime']['output']>` |
| `dates` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `filds` | `Maybe<ComponentNewNego>` |
| `hearotMeyuchadot` | `Maybe<Scalars['String']['output']>` |
| `howMany` | `Maybe<Scalars['Long']['output']>` |
| `isMonth` | `Maybe<Scalars['Boolean']['output']>` |
| `isOriginal` | `Maybe<Scalars['Boolean']['output']>` |
| `isRishon` | `Maybe<Scalars['Boolean']['output']>` |
| `location` | `Maybe<Array<Maybe<ComponentNewLocation>>>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `ordern` | `Maybe<Scalars['Int']['output']>` |
| `pendm` | `Maybe<PendmEntityResponse>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `proposedBy` | `Maybe<Enum_Negopendmission_Proposedby>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `shiftPattern` | `Maybe<Scalars['JSON']['output']>` |
| `shiftsMax` | `Maybe<Scalars['Int']['output']>` |
| `shiftsMin` | `Maybe<Scalars['Int']['output']>` |
| `skills` | `Maybe<SkillRelationResponseCollection>` |
| `status` | `Maybe<Enum_Negopendmission_Status>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `total` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `work_ways` | `Maybe<WorkWayRelationResponseCollection>` |

### Negotiation
| Field | Type |
|-------|------|
| `arguments` | `Maybe<ArgumentRelationResponseCollection>` |
| `clauses` | `Maybe<ClauseRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdByEmail` | `Maybe<Scalars['String']['output']>` |
| `creator` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `cuntries` | `Maybe<CuntryRelationResponseCollection>` |
| `currentRound` | `Maybe<Scalars['Int']['output']>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `isLocal` | `Maybe<Scalars['Boolean']['output']>` |
| `issues` | `Maybe<IssueRelationResponseCollection>` |
| `maxRounds` | `Maybe<Scalars['Int']['output']>` |
| `ownerExternalId` | `Maybe<Scalars['String']['output']>` |
| `participants` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `positions` | `Maybe<PositionRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `resolution` | `Maybe<Scalars['JSON']['output']>` |
| `scaleMax` | `Maybe<Scalars['Int']['output']>` |
| `scaleMin` | `Maybe<Scalars['Int']['output']>` |
| `shareToken` | `Maybe<Scalars['String']['output']>` |
| `sourceId` | `Maybe<Scalars['String']['output']>` |
| `sourceMeta` | `Maybe<Scalars['JSON']['output']>` |
| `sourceType` | `Maybe<Scalars['String']['output']>` |
| `status` | `Maybe<Enum_Negotiation_Status>` |
| `topic` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `visibility` | `Maybe<Enum_Negotiation_Visibility>` |

### NoticeDismissal
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `noticeKey` | `Scalars['String']['output']` |
| `until` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### NoticePref
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `lastSeenAt` | `Maybe<Scalars['DateTime']['output']>` |
| `milon` | `Maybe<Scalars['JSON']['output']>` |
| `mutedProjects` | `Maybe<Scalars['JSON']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### OpenMashaabim
| Field | Type |
|-------|------|
| `archiveEffectiveFrom` | `Maybe<Scalars['DateTime']['output']>` |
| `archive_decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `askms` | `Maybe<AskmRelationResponseCollection>` |
| `backfill` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleSize` | `Maybe<Scalars['Int']['output']>` |
| `declinedsps` | `Maybe<SpRelationResponseCollection>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `dormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `easy` | `Maybe<Scalars['Float']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `extractedKey` | `Maybe<Scalars['String']['output']>` |
| `haamadapruvs` | `Maybe<HaamadapruvRelationResponseCollection>` |
| `haamadas` | `Maybe<HaamadaRelationResponseCollection>` |
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `howMeny` | `Maybe<Scalars['Long']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `kindOf` | `Maybe<Enum_Openmashaabim_Kindof>` |
| `lifecycle` | `Maybe<Enum_Openmashaabim_Lifecycle>` |
| `linkto` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `maagad` | `Maybe<MaagadEntityResponse>` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `mashaabim` | `Maybe<MashaabimEntityResponse>` |
| `match_suggestions` | `Maybe<MatchSuggestionRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `nego_mashes` | `Maybe<NegoMashRelationResponseCollection>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `ratson_proposal` | `Maybe<RatsonProposalEntityResponse>` |
| `recurring` | `Maybe<Scalars['Boolean']['output']>` |
| `rikmashes` | `Maybe<RikmashRelationResponseCollection>` |
| `source` | `Maybe<Enum_Openmashaabim_Source>` |
| `splited` | `Maybe<Scalars['Boolean']['output']>` |
| `spnot` | `Maybe<Scalars['String']['output']>` |
| `sps` | `Maybe<SpRelationResponseCollection>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualedf` | `Maybe<Scalars['DateTime']['output']>` |
| `stipend_program` | `Maybe<StipendProgramEntityResponse>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |

### OpenMission
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `archiveEffectiveFrom` | `Maybe<Scalars['DateTime']['output']>` |
| `archive_decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `archived` | `Scalars['Boolean']['output']` |
| `asks` | `Maybe<AskRelationResponseCollection>` |
| `backfill` | `Maybe<Scalars['JSON']['output']>` |
| `baseRate` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `dates` | `Maybe<Scalars['DateTime']['output']>` |
| `declined` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `dormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `extractedKey` | `Maybe<Scalars['String']['output']>` |
| `hatzaas` | `Maybe<HatzaaRelationResponseCollection>` |
| `hearotMeyuchadot` | `Maybe<Scalars['String']['output']>` |
| `howMeny` | `Maybe<Scalars['Long']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isRishon` | `Maybe<Scalars['Boolean']['output']>` |
| `isYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `isglobal` | `Maybe<Scalars['Boolean']['output']>` |
| `iskvua` | `Maybe<Scalars['Boolean']['output']>` |
| `isshift` | `Maybe<Scalars['Boolean']['output']>` |
| `lifecycle` | `Maybe<Enum_Openmission_Lifecycle>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<OpenMissionRelationResponseCollection>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `maagad` | `Maybe<MaagadEntityResponse>` |
| `match_suggestions` | `Maybe<MatchSuggestionRelationResponseCollection>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `mission` | `Maybe<MissionEntityResponse>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pendm` | `Maybe<PendmEntityResponse>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `pledges` | `Maybe<PledgeRelationResponseCollection>` |
| `privatlinks` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publicklinks` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `ratson_proposals` | `Maybe<RatsonProposalRelationResponseCollection>` |
| `rishon` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `rishonves` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `skills` | `Maybe<SkillRelationResponseCollection>` |
| `source` | `Maybe<Enum_Openmission_Source>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `stipendCostShare` | `Maybe<Scalars['Float']['output']>` |
| `stipendFunder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `stipendMode` | `Maybe<Enum_Openmission_Stipendmode>` |
| `stipendRate` | `Maybe<Scalars['Float']['output']>` |
| `stipend_pledges` | `Maybe<StipendPledgeRelationResponseCollection>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `usersNotRelevant` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vallues` | `Maybe<VallueRelationResponseCollection>` |
| `work_ways` | `Maybe<WorkWayRelationResponseCollection>` |

### Opportunity
| Field | Type |
|-------|------|
| `agentName` | `Maybe<Scalars['String']['output']>` |
| `budgetMax` | `Maybe<Scalars['Float']['output']>` |
| `budgetMin` | `Maybe<Scalars['Float']['output']>` |
| `canonicalUrl` | `Maybe<Scalars['String']['output']>` |
| `compensation` | `Maybe<Enum_Opportunity_Compensation>` |
| `contactPolicy` | `Maybe<Enum_Opportunity_Contactpolicy>` |
| `contentHash` | `Maybe<Scalars['String']['output']>` |
| `contentKey` | `Maybe<Scalars['String']['output']>` |
| `convertedTo` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currency` | `Maybe<Scalars['String']['output']>` |
| `expiresAt` | `Maybe<Scalars['DateTime']['output']>` |
| `feedback` | `Maybe<Enum_Opportunity_Feedback>` |
| `feedbackAt` | `Maybe<Scalars['DateTime']['output']>` |
| `fitAt` | `Maybe<Scalars['DateTime']['output']>` |
| `fitReasons` | `Maybe<Scalars['JSON']['output']>` |
| `fitScore` | `Maybe<Scalars['Int']['output']>` |
| `importedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `kind` | `Maybe<Enum_Opportunity_Kind>` |
| `locationText` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `reasonLang` | `Maybe<Scalars['String']['output']>` |
| `reasonText` | `Maybe<Scalars['String']['output']>` |
| `remote` | `Maybe<Scalars['Boolean']['output']>` |
| `seenAt` | `Maybe<Scalars['DateTime']['output']>` |
| `skillWords` | `Maybe<Scalars['JSON']['output']>` |
| `source` | `Maybe<Enum_Opportunity_Source>` |
| `sourceName` | `Maybe<Scalars['String']['output']>` |
| `sourceRef` | `Maybe<Scalars['String']['output']>` |
| `sourceUrl` | `Maybe<Scalars['String']['output']>` |
| `status` | `Maybe<Enum_Opportunity_Status>` |
| `summary` | `Maybe<Scalars['String']['output']>` |
| `title` | `Scalars['String']['output']` |
| `trust` | `Maybe<Enum_Opportunity_Trust>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `urlKey` | `Maybe<Scalars['String']['output']>` |
| `visibility` | `Maybe<Enum_Opportunity_Visibility>` |

### Order
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `buyerEmail` | `Maybe<Scalars['String']['output']>` |
| `buyerName` | `Maybe<Scalars['String']['output']>` |
| `buyerPhone` | `Maybe<Scalars['String']['output']>` |
| `buyer_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currencyCode` | `Maybe<Scalars['String']['output']>` |
| `customerRef` | `Maybe<Scalars['String']['output']>` |
| `deliveryAddress` | `Maybe<Scalars['JSON']['output']>` |
| `deliveryPreference` | `Maybe<Enum_Order_Deliverypreference>` |
| `displayNumber` | `Maybe<Scalars['String']['output']>` |
| `expiresAt` | `Maybe<Scalars['DateTime']['output']>` |
| `externalId` | `Maybe<Scalars['String']['output']>` |
| `fulfilledAt` | `Maybe<Scalars['DateTime']['output']>` |
| `fulfillmentPending` | `Maybe<Scalars['Boolean']['output']>` |
| `holder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `leads` | `Maybe<LeadRelationResponseCollection>` |
| `lines` | `Maybe<OrderLineRelationResponseCollection>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `oversold` | `Maybe<Scalars['Boolean']['output']>` |
| `paidAt` | `Maybe<Scalars['DateTime']['output']>` |
| `paymentMethod` | `Maybe<Scalars['String']['output']>` |
| `paymentRef` | `Maybe<Scalars['String']['output']>` |
| `project` | `ProjectEntityResponse` |
| `publicTokenHash` | `Maybe<Scalars['String']['output']>` |
| `ref` | `Scalars['String']['output']` |
| `requestedDate` | `Maybe<Scalars['DateTime']['output']>` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `sheirutpends` | `Maybe<SheirutpendRelationResponseCollection>` |
| `shippedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `shipping` | `Maybe<Scalars['JSON']['output']>` |
| `source` | `Maybe<Enum_Order_Source>` |
| `status` | `Maybe<Enum_Order_Status>` |
| `stockMoves` | `Maybe<Scalars['JSON']['output']>` |
| `total` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### OrderLine
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currencyCode` | `Maybe<Scalars['String']['output']>` |
| `discount` | `Maybe<Scalars['Float']['output']>` |
| `imageUrlSnapshot` | `Maybe<Scalars['String']['output']>` |
| `lineTotal` | `Maybe<Scalars['Float']['output']>` |
| `listPrice` | `Maybe<Scalars['Float']['output']>` |
| `matanot` | `MatanotEntityResponse` |
| `nameSnapshot` | `Maybe<Scalars['String']['output']>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `optionLabelSnapshot` | `Maybe<Scalars['String']['output']>` |
| `order` | `OrderEntityResponse` |
| `position` | `Maybe<Scalars['Int']['output']>` |
| `promotion` | `Maybe<PromotionEntityResponse>` |
| `quantity` | `Scalars['Float']['output']` |
| `skuSnapshot` | `Maybe<Scalars['String']['output']>` |
| `unitPrice` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `variant` | `Maybe<ProductVariantEntityResponse>` |

### Outreach
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `from` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `inviteResult` | `Maybe<Scalars['String']['output']>` |
| `kind` | `Enum_Outreach_Kind` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `noteByAi` | `Maybe<Scalars['Boolean']['output']>` |
| `openMashaabimIds` | `Maybe<Scalars['JSON']['output']>` |
| `openMissionIds` | `Maybe<Scalars['JSON']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `respondedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `sentAt` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Enum_Outreach_Status>` |
| `to` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Pagination
| Field | Type |
|-------|------|
| `page` | `Scalars['Int']['output']` |
| `pageCount` | `Scalars['Int']['output']` |
| `pageSize` | `Scalars['Int']['output']` |
| `total` | `Scalars['Int']['output']` |

### PaginationArg
| Field | Type |
|-------|------|
| `limit` | `InputMaybe<Scalars['Int']['input']>` |
| `page` | `InputMaybe<Scalars['Int']['input']>` |
| `pageSize` | `InputMaybe<Scalars['Int']['input']>` |
| `start` | `InputMaybe<Scalars['Int']['input']>` |

### Partof
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `askms` | `Maybe<AskmRelationResponseCollection>` |
| `asks` | `Maybe<AskRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `default` | `Maybe<Scalars['Boolean']['output']>` |
| `finiapruvals` | `Maybe<FiniapruvalRelationResponseCollection>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `maaps` | `Maybe<MaapRelationResponseCollection>` |
| `mashabetahaliches` | `Maybe<MashabetahalichRelationResponseCollection>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `matanot_recipe_missions` | `Maybe<MatanotRecipeMissionRelationResponseCollection>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `pmashes` | `Maybe<PmashRelationResponseCollection>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `sheirut_fulfillments` | `Maybe<SheirutFulfillmentRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Pendm
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `baseRate` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `dates` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `diun` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `dormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `hearotMeyuchadot` | `Maybe<Scalars['String']['output']>` |
| `howMeny` | `Maybe<Scalars['Long']['output']>` |
| `isLast` | `Maybe<Scalars['Boolean']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `isglobal` | `Maybe<Scalars['Boolean']['output']>` |
| `iskvua` | `Maybe<Scalars['Boolean']['output']>` |
| `isshift` | `Maybe<Scalars['Boolean']['output']>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `matanot_recipe_missions` | `Maybe<MatanotRecipeMissionRelationResponseCollection>` |
| `mission` | `Maybe<MissionEntityResponse>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `nego` | `Maybe<Array<Maybe<ComponentNewNego>>>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pendingInvites` | `Maybe<Scalars['JSON']['output']>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `privatlinks` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publicklinks` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `rishon` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `rishonves` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `skills` | `Maybe<SkillRelationResponseCollection>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `stipendCostShare` | `Maybe<Scalars['Float']['output']>` |
| `stipendFunder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `stipendMode` | `Maybe<Enum_Pendm_Stipendmode>` |
| `stipendRate` | `Maybe<Scalars['Float']['output']>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<Array<Maybe<ComponentProjectsPendmnego>>>` |
| `vallues` | `Maybe<VallueRelationResponseCollection>` |
| `work_ways` | `Maybe<WorkWayRelationResponseCollection>` |

### Pgisha
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `available` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `desc` | `Maybe<Scalars['String']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `guests` | `Maybe<Scalars['JSON']['output']>` |
| `isLive` | `Maybe<Scalars['Boolean']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<PgishaRelationResponseCollection>` |
| `meeting` | `Maybe<Array<Maybe<ComponentNewMeeting>>>` |
| `meetingStartedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `pendingStart` | `Maybe<Scalars['Boolean']['output']>` |
| `pgishauserpends` | `Maybe<PgishauserpendRelationResponseCollection>` |
| `pgishausers` | `Maybe<PgishauserRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `set` | `Maybe<Scalars['Boolean']['output']>` |
| `startRequestedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `startRequestedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `startedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `videoLink` | `Maybe<Scalars['String']['output']>` |

### Pgishauser
| Field | Type |
|-------|------|
| `available` | `Maybe<Scalars['Boolean']['output']>` |
| `availableUntil` | `Maybe<Scalars['DateTime']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `pgishas` | `Maybe<PgishaRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `readyForStart` | `Maybe<Scalars['Boolean']['output']>` |
| `uid` | `Scalars['String']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Pgishauserpend
| Field | Type |
|-------|------|
| `approved` | `Maybe<Scalars['Boolean']['output']>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `pgisha` | `Maybe<PgishaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Pledge
| Field | Type |
|-------|------|
| `amount` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `donors` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `expiry` | `Maybe<Scalars['DateTime']['output']>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Enum_Pledge_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Plugin
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `door` | `Maybe<Scalars['String']['output']>` |
| `icon` | `Maybe<Scalars['String']['output']>` |
| `key` | `Scalars['String']['output']` |
| `name` | `Scalars['String']['output']` |
| `page` | `Scalars['String']['output']` |
| `registeredBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `source` | `Maybe<Scalars['String']['output']>` |
| `state` | `Enum_Plugin_State` |
| `stateChangedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### PluginInstall
| Field | Type |
|-------|------|
| `changedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `grantedScopes` | `Maybe<Scalars['JSON']['output']>` |
| `installedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `manifest` | `Maybe<Scalars['JSON']['output']>` |
| `pluginKey` | `Scalars['String']['output']` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `settings` | `Maybe<Scalars['JSON']['output']>` |
| `state` | `Enum_Plugininstall_State` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### PluginRecord
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `data` | `Maybe<Scalars['JSON']['output']>` |
| `kind` | `Scalars['String']['output']` |
| `pluginKey` | `Scalars['String']['output']` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `recordId` | `Scalars['String']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedByUser` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Pmash
| Field | Type |
|-------|------|
| `archived` | `Scalars['Boolean']['output']` |
| `as_project` | `Maybe<ProjectEntityResponse>` |
| `askm` | `Maybe<AskmEntityResponse>` |
| `backfill` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleSize` | `Maybe<Scalars['Int']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `diun` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `dormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `easy` | `Maybe<Scalars['Float']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `isMaap` | `Maybe<Scalars['Boolean']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isSelfProposal` | `Maybe<Scalars['Boolean']['output']>` |
| `isYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `kindOf` | `Maybe<Enum_Pmash_Kindof>` |
| `linkto` | `Maybe<Scalars['String']['output']>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `mashaabim` | `Maybe<MashaabimEntityResponse>` |
| `mashabetahaliches` | `Maybe<MashabetahalichRelationResponseCollection>` |
| `matanot_recipe_resources` | `Maybe<MatanotRecipeResourceRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `nego_mashes` | `Maybe<NegoMashRelationResponseCollection>` |
| `negom` | `Maybe<Array<Maybe<ComponentNewNegom>>>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `partofs` | `Maybe<PartofRelationResponseCollection>` |
| `pendingInvites` | `Maybe<Scalars['JSON']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `recurring` | `Maybe<Scalars['Boolean']['output']>` |
| `selfProposalUser` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `sheirut_fulfillments` | `Maybe<SheirutFulfillmentRelationResponseCollection>` |
| `spnot` | `Maybe<Scalars['String']['output']>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualedf` | `Maybe<Scalars['DateTime']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Position
| Field | Type |
|-------|------|
| `aiMeta` | `Maybe<Scalars['JSON']['output']>` |
| `arguments` | `Maybe<ArgumentRelationResponseCollection>` |
| `author` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `authorEmail` | `Maybe<Scalars['String']['output']>` |
| `authorExternalId` | `Maybe<Scalars['String']['output']>` |
| `authorType` | `Maybe<Enum_Position_Authortype>` |
| `clauses` | `Maybe<ClauseRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `heading` | `Maybe<Scalars['String']['output']>` |
| `intensity` | `Maybe<Scalars['Int']['output']>` |
| `isAnchor` | `Maybe<Scalars['Boolean']['output']>` |
| `kind` | `Maybe<Enum_Position_Kind>` |
| `location` | `Maybe<Scalars['Float']['output']>` |
| `negotiation` | `Maybe<NegotiationEntityResponse>` |
| `order` | `Maybe<Scalars['Int']['output']>` |
| `pole` | `Maybe<Enum_Position_Pole>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `relativePlacement` | `Maybe<Scalars['JSON']['output']>` |
| `selfPlacement` | `Maybe<Scalars['Int']['output']>` |
| `tags` | `Maybe<Scalars['JSON']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `voters` | `Maybe<Scalars['JSON']['output']>` |
| `votes` | `Maybe<Scalars['Int']['output']>` |

### PricePoint
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `from` | `Scalars['DateTime']['output']` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `promotion` | `Maybe<PromotionEntityResponse>` |
| `source` | `Enum_Pricepoint_Source` |
| `to` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `variant` | `Maybe<ProductVariantEntityResponse>` |

### ProductOption
| Field | Type |
|-------|------|
| `active` | `Maybe<Scalars['Boolean']['output']>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `key` | `Scalars['String']['output']` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<ProductOptionRelationResponseCollection>` |
| `name` | `Scalars['String']['output']` |
| `position` | `Maybe<Scalars['Int']['output']>` |
| `project` | `ProjectEntityResponse` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `values` | `Array<Maybe<ComponentShopOptionValue>>` |

### ProductVariant
| Field | Type |
|-------|------|
| `active` | `Maybe<Scalars['Boolean']['output']>` |
| `axisKey` | `Scalars['String']['output']` |
| `barcode` | `Maybe<Scalars['String']['output']>` |
| `compareAtPrice` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `externalKey` | `Maybe<Scalars['String']['output']>` |
| `matanot` | `MatanotEntityResponse` |
| `matanot_recipe_resources` | `Maybe<MatanotRecipeResourceRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `optionValues` | `Scalars['JSON']['output']` |
| `pics` | `Maybe<UploadFileRelationResponseCollection>` |
| `position` | `Maybe<Scalars['Int']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `project` | `ProjectEntityResponse` |
| `quant` | `Maybe<Scalars['Float']['output']>` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `sku` | `Scalars['String']['output']` |
| `unlimited` | `Maybe<Scalars['Boolean']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `weightGrams` | `Maybe<Scalars['Int']['output']>` |

### Project
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `addHoursManualy` | `Maybe<Scalars['Boolean']['output']>` |
| `api_keys` | `Maybe<ApiKeyRelationResponseCollection>` |
| `askms` | `Maybe<AskmRelationResponseCollection>` |
| `askms_as` | `Maybe<AskmRelationResponseCollection>` |
| `asks` | `Maybe<AskRelationResponseCollection>` |
| `askwants` | `Maybe<AskwantRelationResponseCollection>` |
| `assistant_sessions` | `Maybe<AssistantSessionRelationResponseCollection>` |
| `city` | `Maybe<Scalars['String']['output']>` |
| `codeLicense` | `Maybe<Enum_Project_Codelicense>` |
| `codeLicenseOpenYears` | `Maybe<Scalars['Int']['output']>` |
| `codeLicenseSince` | `Maybe<Scalars['DateTime']['output']>` |
| `countries` | `Maybe<CuntryRelationResponseCollection>` |
| `coverOpening` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currencyCode` | `Maybe<Scalars['String']['output']>` |
| `deals` | `Maybe<DealRelationResponseCollection>` |
| `decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `deffinitions` | `Maybe<DeffinitionRelationResponseCollection>` |
| `descripFor` | `Maybe<Scalars['String']['output']>` |
| `discordlink` | `Maybe<Scalars['String']['output']>` |
| `dormancyDays` | `Maybe<Scalars['Int']['output']>` |
| `drivelink` | `Maybe<Scalars['String']['output']>` |
| `fblink` | `Maybe<Scalars['String']['output']>` |
| `finiapruvals` | `Maybe<FiniapruvalRelationResponseCollection>` |
| `finnishedM72HForDecline` | `Maybe<Scalars['Boolean']['output']>` |
| `finnishedMAllApruve` | `Maybe<Scalars['Boolean']['output']>` |
| `finnished_missions` | `Maybe<FinnishedMissionRelationResponseCollection>` |
| `formerSlugs` | `Maybe<Scalars['String']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `githublink` | `Maybe<Scalars['String']['output']>` |
| `haamadapruvs` | `Maybe<HaamadapruvRelationResponseCollection>` |
| `haamadas` | `Maybe<HaamadaRelationResponseCollection>` |
| `halukas` | `Maybe<HalukaRelationResponseCollection>` |
| `halukas_recive` | `Maybe<HalukaRelationResponseCollection>` |
| `isMachzikim` | `Maybe<Scalars['Boolean']['output']>` |
| `isMachzikimPublik` | `Maybe<Scalars['Boolean']['output']>` |
| `isOt` | `Maybe<Scalars['Boolean']['output']>` |
| `isPlatform` | `Maybe<Scalars['Boolean']['output']>` |
| `joinPolicy` | `Maybe<Enum_Project_Joinpolicy>` |
| `leadSettings` | `Maybe<Scalars['JSON']['output']>` |
| `leads` | `Maybe<LeadRelationResponseCollection>` |
| `linkToWebsite` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<ProjectRelationResponseCollection>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `look` | `Maybe<Scalars['JSON']['output']>` |
| `maaps` | `Maybe<MaapRelationResponseCollection>` |
| `machshirs` | `Maybe<MachshirRelationResponseCollection>` |
| `mashaabims` | `Maybe<MashaabimRelationResponseCollection>` |
| `mashabetahaliches` | `Maybe<MashabetahalichRelationResponseCollection>` |
| `mashabetahaliches_owned` | `Maybe<MashabetahalichRelationResponseCollection>` |
| `matanotofs` | `Maybe<MatanotRelationResponseCollection>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `nameKind` | `Maybe<Enum_Project_Namekind>` |
| `newMeMissionOuto72ho` | `Maybe<Scalars['Boolean']['output']>` |
| `newOpenMissionAllApruve` | `Maybe<Scalars['Boolean']['output']>` |
| `newOpenMotoAfter72hoursWithnono` | `Maybe<Scalars['Boolean']['output']>` |
| `newmeOpenAllapruve` | `Maybe<Scalars['Boolean']['output']>` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `opportunities` | `Maybe<OpportunityRelationResponseCollection>` |
| `outreaches` | `Maybe<OutreachRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `pics` | `Maybe<UploadFileRelationResponseCollection>` |
| `pledges` | `Maybe<PledgeRelationResponseCollection>` |
| `pmashes` | `Maybe<PmashRelationResponseCollection>` |
| `pmashes_as` | `Maybe<PmashRelationResponseCollection>` |
| `profilePic` | `Maybe<UploadFileEntityResponse>` |
| `projectName` | `Scalars['String']['output']` |
| `project_plan_boards` | `Maybe<ProjectPlanBoardRelationResponseCollection>` |
| `project_repos` | `Maybe<ProjectRepoRelationResponseCollection>` |
| `promoPolicy` | `Maybe<Scalars['JSON']['output']>` |
| `promotions` | `Maybe<PromotionRelationResponseCollection>` |
| `publicDescription` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson_proposals` | `Maybe<RatsonProposalRelationResponseCollection>` |
| `ratsons_offered` | `Maybe<RatsonRelationResponseCollection>` |
| `resource_bookings` | `Maybe<ResourceBookingRelationResponseCollection>` |
| `restime` | `Maybe<Enum_Project_Restime>` |
| `rikma_events` | `Maybe<RikmaEventRelationResponseCollection>` |
| `rikmashes` | `Maybe<RikmashRelationResponseCollection>` |
| `rikmashes_owned` | `Maybe<RikmashRelationResponseCollection>` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `sales_source` | `Maybe<SaleRelationResponseCollection>` |
| `sheirutpends` | `Maybe<SheirutpendRelationResponseCollection>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `sheiruts_sourced` | `Maybe<SheirutRelationResponseCollection>` |
| `shiftCloseOffsetHours` | `Maybe<Scalars['Int']['output']>` |
| `shiftCycleDays` | `Maybe<Scalars['Int']['output']>` |
| `shiftDraftWindowHours` | `Maybe<Scalars['Int']['output']>` |
| `shift_plans` | `Maybe<ShiftPlanRelationResponseCollection>` |
| `shipping` | `Maybe<Scalars['JSON']['output']>` |
| `site_share_contributions` | `Maybe<SiteShareContributionRelationResponseCollection>` |
| `slug` | `Maybe<Scalars['String']['output']>` |
| `space_docs` | `Maybe<SpaceDocRelationResponseCollection>` |
| `spirit` | `Maybe<Enum_Project_Spirit>` |
| `splitRule` | `Maybe<Scalars['JSON']['output']>` |
| `sps` | `Maybe<SpRelationResponseCollection>` |
| `stakes_held` | `Maybe<RikmaStakeRelationResponseCollection>` |
| `stakes_hosted` | `Maybe<RikmaStakeRelationResponseCollection>` |
| `stipendDefaultCostShare` | `Maybe<Scalars['Float']['output']>` |
| `stipendDefaultRate` | `Maybe<Scalars['Float']['output']>` |
| `stipendPolicy` | `Maybe<Enum_Project_Stipendpolicy>` |
| `stipend_payments` | `Maybe<StipendPaymentRelationResponseCollection>` |
| `stipend_pledges` | `Maybe<StipendPledgeRelationResponseCollection>` |
| `stipend_programs` | `Maybe<StipendProgramRelationResponseCollection>` |
| `supportPage` | `Maybe<Enum_Project_Supportpage>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `timeToP` | `Maybe<Enum_Project_Timetop>` |
| `timerOnlyTOrAlsoManuallyF` | `Maybe<Scalars['Boolean']['output']>` |
| `timers` | `Maybe<TimerRelationResponseCollection>` |
| `tosplits` | `Maybe<TosplitRelationResponseCollection>` |
| `totalinyearone` | `Maybe<Scalars['Float']['output']>` |
| `totalinyearsec` | `Maybe<Scalars['Float']['output']>` |
| `totalmaxyearone` | `Maybe<Scalars['Float']['output']>` |
| `totalmaxyearsec` | `Maybe<Scalars['Float']['output']>` |
| `totalminyearone` | `Maybe<Scalars['Float']['output']>` |
| `totalminyearsec` | `Maybe<Scalars['Float']['output']>` |
| `twiterlink` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `user_1s` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `usersOfP` | `Maybe<Array<Maybe<ComponentProjectsUsersOf>>>` |
| `vallues` | `Maybe<VallueRelationResponseCollection>` |
| `watsapplink` | `Maybe<Scalars['String']['output']>` |
| `welcom_tops` | `Maybe<WelcomTopRelationResponseCollection>` |
| `work_ways` | `Maybe<WorkWayRelationResponseCollection>` |
| `zohars` | `Maybe<ZoharRelationResponseCollection>` |

### ProjectPlanBoard
| Field | Type |
|-------|------|
| `ai_meta` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `creator` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `expandedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `items` | `Maybe<ProjectPlanItemRelationResponseCollection>` |
| `order` | `Maybe<Scalars['Int']['output']>` |
| `origin` | `Maybe<Enum_Projectplanboard_Origin>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `rationale` | `Maybe<Scalars['String']['output']>` |
| `revisionNote` | `Maybe<Scalars['String']['output']>` |
| `sourceText` | `Maybe<Scalars['String']['output']>` |
| `status` | `Maybe<Enum_Projectplanboard_Status>` |
| `title` | `Scalars['String']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ProjectPlanItem
| Field | Type |
|-------|------|
| `board` | `Maybe<ProjectPlanBoardEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdRef` | `Maybe<Scalars['JSON']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `existingRef` | `Maybe<Scalars['JSON']['output']>` |
| `imp` | `Maybe<Enum_Projectplanitem_Imp>` |
| `kind` | `Enum_Projectplanitem_Kind` |
| `name` | `Scalars['String']['output']` |
| `order` | `Maybe<Scalars['Int']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `spec` | `Maybe<Scalars['JSON']['output']>` |
| `status` | `Maybe<Enum_Projectplanitem_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ProjectRepo
| Field | Type |
|-------|------|
| `connectedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `defaultBranch` | `Maybe<Scalars['String']['output']>` |
| `installationId` | `Maybe<Scalars['String']['output']>` |
| `isPrivate` | `Maybe<Scalars['Boolean']['output']>` |
| `license` | `Maybe<Scalars['String']['output']>` |
| `name` | `Scalars['String']['output']` |
| `owner` | `Scalars['String']['output']` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `provider` | `Maybe<Enum_Projectrepo_Provider>` |
| `repoId` | `Scalars['String']['output']` |
| `status` | `Maybe<Enum_Projectrepo_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Promotion
| Field | Type |
|-------|------|
| `capOrders` | `Maybe<Scalars['Int']['output']>` |
| `capUnits` | `Maybe<Scalars['Int']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `currencyCode` | `Maybe<Scalars['String']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `endedReason` | `Maybe<Enum_Promotion_Endedreason>` |
| `endsAt` | `Maybe<Scalars['DateTime']['output']>` |
| `kind` | `Enum_Promotion_Kind` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `order_lines` | `Maybe<OrderLineRelationResponseCollection>` |
| `pausedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `pausedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `perOrderMax` | `Maybe<Scalars['Int']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `proposedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `rule` | `Maybe<Scalars['JSON']['output']>` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `scope` | `Maybe<Scalars['JSON']['output']>` |
| `startsAt` | `Maybe<Scalars['DateTime']['output']>` |
| `stats` | `Maybe<Scalars['JSON']['output']>` |
| `status` | `Enum_Promotion_Status` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `usedOrders` | `Maybe<Scalars['Int']['output']>` |
| `usedUnits` | `Maybe<Scalars['Float']['output']>` |

### ProviderProfile
| Field | Type |
|-------|------|
| `ai_meta` | `Maybe<Scalars['JSON']['output']>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `avg_rating` | `Maybe<Scalars['Float']['output']>` |
| `bio_raw` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `display_name` | `Maybe<Scalars['String']['output']>` |
| `lat` | `Maybe<Scalars['Float']['output']>` |
| `lng` | `Maybe<Scalars['Float']['output']>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `owner_id` | `Maybe<Scalars['String']['output']>` |
| `owner_type` | `Maybe<Enum_Providerprofile_Owner_Type>` |
| `pinecone_id` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `radius_km` | `Maybe<Scalars['Int']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Query
| Field | Type |
|-------|------|
| `act` | `Maybe<ActEntityResponse>` |
| `acts` | `Maybe<ActEntityResponseCollection>` |
| `actt` | `Maybe<ActtEntityResponse>` |
| `actts` | `Maybe<ActtEntityResponseCollection>` |
| `aiKey` | `Maybe<AiKeyEntityResponse>` |
| `aiKeys` | `Maybe<AiKeyEntityResponseCollection>` |
| `amanaAnswer` | `Maybe<AmanaAnswerEntityResponse>` |
| `amanaAnswers` | `Maybe<AmanaAnswerEntityResponseCollection>` |
| `amanaIntention` | `Maybe<AmanaIntentionEntityResponse>` |
| `amanaIntentions` | `Maybe<AmanaIntentionEntityResponseCollection>` |
| `amanaProposal` | `Maybe<AmanaProposalEntityResponse>` |
| `amanaProposals` | `Maybe<AmanaProposalEntityResponseCollection>` |
| `amanaSaying` | `Maybe<AmanaSayingEntityResponse>` |
| `amanaSayings` | `Maybe<AmanaSayingEntityResponseCollection>` |
| `amanaSignature` | `Maybe<AmanaSignatureEntityResponse>` |
| `amanaSignatures` | `Maybe<AmanaSignatureEntityResponseCollection>` |
| `amanaText` | `Maybe<AmanaTextEntityResponse>` |
| `amanaTexts` | `Maybe<AmanaTextEntityResponseCollection>` |
| `amanaVersion` | `Maybe<AmanaVersionEntityResponse>` |
| `amanaVersions` | `Maybe<AmanaVersionEntityResponseCollection>` |
| `apiKey` | `Maybe<ApiKeyEntityResponse>` |
| `apiKeys` | `Maybe<ApiKeyEntityResponseCollection>` |
| `argument` | `Maybe<ArgumentEntityResponse>` |
| `arguments` | `Maybe<ArgumentEntityResponseCollection>` |
| `ask` | `Maybe<AskEntityResponse>` |
| `askm` | `Maybe<AskmEntityResponse>` |
| `askms` | `Maybe<AskmEntityResponseCollection>` |
| `asks` | `Maybe<AskEntityResponseCollection>` |
| `askwant` | `Maybe<AskwantEntityResponse>` |
| `askwants` | `Maybe<AskwantEntityResponseCollection>` |
| `assistantSession` | `Maybe<AssistantSessionEntityResponse>` |
| `assistantSessions` | `Maybe<AssistantSessionEntityResponseCollection>` |
| `bakasha` | `Maybe<BakashaEntityResponse>` |
| `bakashas` | `Maybe<BakashaEntityResponseCollection>` |
| `categories` | `Maybe<CategoryEntityResponseCollection>` |
| `category` | `Maybe<CategoryEntityResponse>` |
| `chezin` | `Maybe<ChezinEntityResponse>` |
| `chezins` | `Maybe<ChezinEntityResponseCollection>` |
| `clause` | `Maybe<ClauseEntityResponse>` |
| `clauses` | `Maybe<ClauseEntityResponseCollection>` |
| `consentEvent` | `Maybe<ConsentEventEntityResponse>` |
| `consentEvents` | `Maybe<ConsentEventEntityResponseCollection>` |
| `contentReport` | `Maybe<ContentReportEntityResponse>` |
| `contentReports` | `Maybe<ContentReportEntityResponseCollection>` |
| `conventionText` | `Maybe<ConventionTextEntityResponse>` |
| `conventionTexts` | `Maybe<ConventionTextEntityResponseCollection>` |
| `cuntries` | `Maybe<CuntryEntityResponseCollection>` |
| `cuntry` | `Maybe<CuntryEntityResponse>` |
| `dea` | `Maybe<DeaEntityResponse>` |
| `deal` | `Maybe<DealEntityResponse>` |
| `deals` | `Maybe<DealEntityResponseCollection>` |
| `deas` | `Maybe<DeaEntityResponseCollection>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `decisions` | `Maybe<DecisionEntityResponseCollection>` |
| `deffinition` | `Maybe<DeffinitionEntityResponse>` |
| `deffinitions` | `Maybe<DeffinitionEntityResponseCollection>` |
| `demoRequest` | `Maybe<DemoRequestEntityResponse>` |
| `demoRequests` | `Maybe<DemoRequestEntityResponseCollection>` |
| `discoveryPref` | `Maybe<DiscoveryPrefEntityResponse>` |
| `discoveryPrefs` | `Maybe<DiscoveryPrefEntityResponseCollection>` |
| `eventRegistration` | `Maybe<EventRegistrationEntityResponse>` |
| `eventRegistrations` | `Maybe<EventRegistrationEntityResponseCollection>` |
| `filtertag` | `Maybe<FiltertagEntityResponse>` |
| `filtertags` | `Maybe<FiltertagEntityResponseCollection>` |
| `finiapruval` | `Maybe<FiniapruvalEntityResponse>` |
| `finiapruvals` | `Maybe<FiniapruvalEntityResponseCollection>` |
| `finnishedMission` | `Maybe<FinnishedMissionEntityResponse>` |
| `finnishedMissions` | `Maybe<FinnishedMissionEntityResponseCollection>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `forumLastSeen` | `Maybe<ForumLastSeenEntityResponse>` |
| `forumLastSeens` | `Maybe<ForumLastSeenEntityResponseCollection>` |
| `forums` | `Maybe<ForumEntityResponseCollection>` |
| `fulfillmentStep` | `Maybe<FulfillmentStepEntityResponse>` |
| `fulfillmentSteps` | `Maybe<FulfillmentStepEntityResponseCollection>` |
| `fxRate` | `Maybe<FxRateEntityResponse>` |
| `fxRates` | `Maybe<FxRateEntityResponseCollection>` |
| `growthProspect` | `Maybe<GrowthProspectEntityResponse>` |
| `growthProspects` | `Maybe<GrowthProspectEntityResponseCollection>` |
| `haamada` | `Maybe<HaamadaEntityResponse>` |
| `haamadapruv` | `Maybe<HaamadapruvEntityResponse>` |
| `haamadapruvs` | `Maybe<HaamadapruvEntityResponseCollection>` |
| `haamadas` | `Maybe<HaamadaEntityResponseCollection>` |
| `haluka` | `Maybe<HalukaEntityResponse>` |
| `halukas` | `Maybe<HalukaEntityResponseCollection>` |
| `hatzaa` | `Maybe<HatzaaEntityResponse>` |
| `hatzaas` | `Maybe<HatzaaEntityResponseCollection>` |
| `hazbaah` | `Maybe<HazbaahEntityResponse>` |
| `hazbaahs` | `Maybe<HazbaahEntityResponseCollection>` |
| `i18NLocale` | `Maybe<I18NLocaleEntityResponse>` |
| `i18NLocales` | `Maybe<I18NLocaleEntityResponseCollection>` |
| `issue` | `Maybe<IssueEntityResponse>` |
| `issues` | `Maybe<IssueEntityResponseCollection>` |
| `lead` | `Maybe<LeadEntityResponse>` |
| `leadActivities` | `Maybe<LeadActivityEntityResponseCollection>` |
| `leadActivity` | `Maybe<LeadActivityEntityResponse>` |
| `leads` | `Maybe<LeadEntityResponseCollection>` |
| `maagad` | `Maybe<MaagadEntityResponse>` |
| `maagadMember` | `Maybe<MaagadMemberEntityResponse>` |
| `maagadMembers` | `Maybe<MaagadMemberEntityResponseCollection>` |
| `maagadOffer` | `Maybe<MaagadOfferEntityResponse>` |
| `maagadOffers` | `Maybe<MaagadOfferEntityResponseCollection>` |
| `maagads` | `Maybe<MaagadEntityResponseCollection>` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `maaps` | `Maybe<MaapEntityResponseCollection>` |
| `machshir` | `Maybe<MachshirEntityResponse>` |
| `machshirs` | `Maybe<MachshirEntityResponseCollection>` |
| `mashaabim` | `Maybe<MashaabimEntityResponse>` |
| `mashaabims` | `Maybe<MashaabimEntityResponseCollection>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `mashabetahaliches` | `Maybe<MashabetahalichEntityResponseCollection>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `matanotRecipeMission` | `Maybe<MatanotRecipeMissionEntityResponse>` |
| `matanotRecipeMissions` | `Maybe<MatanotRecipeMissionEntityResponseCollection>` |
| `matanotRecipeResource` | `Maybe<MatanotRecipeResourceEntityResponse>` |
| `matanotRecipeResources` | `Maybe<MatanotRecipeResourceEntityResponseCollection>` |
| `matanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `matanotpends` | `Maybe<MatanotpendEntityResponseCollection>` |
| `matanots` | `Maybe<MatanotEntityResponseCollection>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `matbeas` | `Maybe<MatbeaEntityResponseCollection>` |
| `matchSuggestion` | `Maybe<MatchSuggestionEntityResponse>` |
| `matchSuggestions` | `Maybe<MatchSuggestionEntityResponseCollection>` |
| `me` | `Maybe<UsersPermissionsMe>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichEntityResponseCollection>` |
| `message` | `Maybe<MessageEntityResponse>` |
| `messages` | `Maybe<MessageEntityResponseCollection>` |
| `mission` | `Maybe<MissionEntityResponse>` |
| `missionOffer` | `Maybe<MissionOfferEntityResponse>` |
| `missionOffers` | `Maybe<MissionOfferEntityResponseCollection>` |
| `missions` | `Maybe<MissionEntityResponseCollection>` |
| `mode` | `Maybe<ModeEntityResponse>` |
| `modes` | `Maybe<ModeEntityResponseCollection>` |
| `monter` | `Maybe<MonterEntityResponse>` |
| `monters` | `Maybe<MonterEntityResponseCollection>` |
| `nego` | `Maybe<NegoEntityResponse>` |
| `negoMash` | `Maybe<NegoMashEntityResponse>` |
| `negoMashes` | `Maybe<NegoMashEntityResponseCollection>` |
| `negopendmission` | `Maybe<NegopendmissionEntityResponse>` |
| `negopendmissions` | `Maybe<NegopendmissionEntityResponseCollection>` |
| `negos` | `Maybe<NegoEntityResponseCollection>` |
| `negotiation` | `Maybe<NegotiationEntityResponse>` |
| `negotiations` | `Maybe<NegotiationEntityResponseCollection>` |
| `noticeDismissal` | `Maybe<NoticeDismissalEntityResponse>` |
| `noticeDismissals` | `Maybe<NoticeDismissalEntityResponseCollection>` |
| `noticePref` | `Maybe<NoticePrefEntityResponse>` |
| `noticePrefs` | `Maybe<NoticePrefEntityResponseCollection>` |
| `openMashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `openMashaabims` | `Maybe<OpenMashaabimEntityResponseCollection>` |
| `openMission` | `Maybe<OpenMissionEntityResponse>` |
| `openMissions` | `Maybe<OpenMissionEntityResponseCollection>` |
| `opportunities` | `Maybe<OpportunityEntityResponseCollection>` |
| `opportunity` | `Maybe<OpportunityEntityResponse>` |
| `order` | `Maybe<OrderEntityResponse>` |
| `orderLine` | `Maybe<OrderLineEntityResponse>` |
| `orderLines` | `Maybe<OrderLineEntityResponseCollection>` |
| `orders` | `Maybe<OrderEntityResponseCollection>` |
| `outreach` | `Maybe<OutreachEntityResponse>` |
| `outreaches` | `Maybe<OutreachEntityResponseCollection>` |
| `partof` | `Maybe<PartofEntityResponse>` |
| `partofs` | `Maybe<PartofEntityResponseCollection>` |
| `pendm` | `Maybe<PendmEntityResponse>` |
| `pendms` | `Maybe<PendmEntityResponseCollection>` |
| `pgisha` | `Maybe<PgishaEntityResponse>` |
| `pgishas` | `Maybe<PgishaEntityResponseCollection>` |
| `pgishauser` | `Maybe<PgishauserEntityResponse>` |
| `pgishauserpend` | `Maybe<PgishauserpendEntityResponse>` |
| `pgishauserpends` | `Maybe<PgishauserpendEntityResponseCollection>` |
| `pgishausers` | `Maybe<PgishauserEntityResponseCollection>` |
| `pledge` | `Maybe<PledgeEntityResponse>` |
| `pledges` | `Maybe<PledgeEntityResponseCollection>` |
| `plugin` | `Maybe<PluginEntityResponse>` |
| `pluginInstall` | `Maybe<PluginInstallEntityResponse>` |
| `pluginInstalls` | `Maybe<PluginInstallEntityResponseCollection>` |
| `pluginRecord` | `Maybe<PluginRecordEntityResponse>` |
| `pluginRecords` | `Maybe<PluginRecordEntityResponseCollection>` |
| `plugins` | `Maybe<PluginEntityResponseCollection>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `pmashes` | `Maybe<PmashEntityResponseCollection>` |
| `position` | `Maybe<PositionEntityResponse>` |
| `positions` | `Maybe<PositionEntityResponseCollection>` |
| `pricePoint` | `Maybe<PricePointEntityResponse>` |
| `pricePoints` | `Maybe<PricePointEntityResponseCollection>` |
| `productOption` | `Maybe<ProductOptionEntityResponse>` |
| `productOptions` | `Maybe<ProductOptionEntityResponseCollection>` |
| `productVariant` | `Maybe<ProductVariantEntityResponse>` |
| `productVariants` | `Maybe<ProductVariantEntityResponseCollection>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `projectPlanBoard` | `Maybe<ProjectPlanBoardEntityResponse>` |
| `projectPlanBoards` | `Maybe<ProjectPlanBoardEntityResponseCollection>` |
| `projectPlanItem` | `Maybe<ProjectPlanItemEntityResponse>` |
| `projectPlanItems` | `Maybe<ProjectPlanItemEntityResponseCollection>` |
| `projectRepo` | `Maybe<ProjectRepoEntityResponse>` |
| `projectRepos` | `Maybe<ProjectRepoEntityResponseCollection>` |
| `projects` | `Maybe<ProjectEntityResponseCollection>` |
| `promotion` | `Maybe<PromotionEntityResponse>` |
| `promotions` | `Maybe<PromotionEntityResponseCollection>` |
| `providerProfile` | `Maybe<ProviderProfileEntityResponse>` |
| `providerProfiles` | `Maybe<ProviderProfileEntityResponseCollection>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `ratsonMatchJob` | `Maybe<RatsonMatchJobEntityResponse>` |
| `ratsonMatchJobs` | `Maybe<RatsonMatchJobEntityResponseCollection>` |
| `ratsonProposal` | `Maybe<RatsonProposalEntityResponse>` |
| `ratsonProposals` | `Maybe<RatsonProposalEntityResponseCollection>` |
| `ratsonShare` | `Maybe<RatsonShareEntityResponse>` |
| `ratsonShares` | `Maybe<RatsonShareEntityResponseCollection>` |
| `ratsons` | `Maybe<RatsonEntityResponseCollection>` |
| `resourceBooking` | `Maybe<ResourceBookingEntityResponse>` |
| `resourceBookings` | `Maybe<ResourceBookingEntityResponseCollection>` |
| `richtext` | `Maybe<RichtextEntityResponse>` |
| `richtexts` | `Maybe<RichtextEntityResponseCollection>` |
| `rikmaEvent` | `Maybe<RikmaEventEntityResponse>` |
| `rikmaEvents` | `Maybe<RikmaEventEntityResponseCollection>` |
| `rikmaStake` | `Maybe<RikmaStakeEntityResponse>` |
| `rikmaStakes` | `Maybe<RikmaStakeEntityResponseCollection>` |
| `rikmash` | `Maybe<RikmashEntityResponse>` |
| `rikmashes` | `Maybe<RikmashEntityResponseCollection>` |
| `rosterPeriod` | `Maybe<RosterPeriodEntityResponse>` |
| `rosterPeriods` | `Maybe<RosterPeriodEntityResponseCollection>` |
| `sale` | `Maybe<SaleEntityResponse>` |
| `sales` | `Maybe<SaleEntityResponseCollection>` |
| `sealedEnvelope` | `Maybe<SealedEnvelopeEntityResponse>` |
| `sealedEnvelopes` | `Maybe<SealedEnvelopeEntityResponseCollection>` |
| `seeder` | `Maybe<SeederEntityResponse>` |
| `seeders` | `Maybe<SeederEntityResponseCollection>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `sheirutFulfillment` | `Maybe<SheirutFulfillmentEntityResponse>` |
| `sheirutFulfillments` | `Maybe<SheirutFulfillmentEntityResponseCollection>` |
| `sheirutnego` | `Maybe<SheirutnegoEntityResponse>` |
| `sheirutnegos` | `Maybe<SheirutnegoEntityResponseCollection>` |
| `sheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `sheirutpends` | `Maybe<SheirutpendEntityResponseCollection>` |
| `sheiruts` | `Maybe<SheirutEntityResponseCollection>` |
| `shift` | `Maybe<ShiftEntityResponse>` |
| `shiftAssignment` | `Maybe<ShiftAssignmentEntityResponse>` |
| `shiftAssignments` | `Maybe<ShiftAssignmentEntityResponseCollection>` |
| `shiftAvailabilities` | `Maybe<ShiftAvailabilityEntityResponseCollection>` |
| `shiftAvailability` | `Maybe<ShiftAvailabilityEntityResponse>` |
| `shiftPlan` | `Maybe<ShiftPlanEntityResponse>` |
| `shiftPlans` | `Maybe<ShiftPlanEntityResponseCollection>` |
| `shifts` | `Maybe<ShiftEntityResponseCollection>` |
| `sidur` | `Maybe<SidurEntityResponse>` |
| `sidurs` | `Maybe<SidurEntityResponseCollection>` |
| `siteReport` | `Maybe<SiteReportEntityResponse>` |
| `siteReports` | `Maybe<SiteReportEntityResponseCollection>` |
| `siteShareContribution` | `Maybe<SiteShareContributionEntityResponse>` |
| `siteShareContributions` | `Maybe<SiteShareContributionEntityResponseCollection>` |
| `skill` | `Maybe<SkillEntityResponse>` |
| `skills` | `Maybe<SkillEntityResponseCollection>` |
| `solution` | `Maybe<SolutionEntityResponse>` |
| `solutions` | `Maybe<SolutionEntityResponseCollection>` |
| `sp` | `Maybe<SpEntityResponse>` |
| `spaceDoc` | `Maybe<SpaceDocEntityResponse>` |
| `spaceDocs` | `Maybe<SpaceDocEntityResponseCollection>` |
| `sps` | `Maybe<SpEntityResponseCollection>` |
| `stipendPayment` | `Maybe<StipendPaymentEntityResponse>` |
| `stipendPayments` | `Maybe<StipendPaymentEntityResponseCollection>` |
| `stipendPledge` | `Maybe<StipendPledgeEntityResponse>` |
| `stipendPledges` | `Maybe<StipendPledgeEntityResponseCollection>` |
| `stipendProgram` | `Maybe<StipendProgramEntityResponse>` |
| `stipendPrograms` | `Maybe<StipendProgramEntityResponseCollection>` |
| `tafkidim` | `Maybe<TafkidimEntityResponse>` |
| `tafkidims` | `Maybe<TafkidimEntityResponseCollection>` |
| `textTranslation` | `Maybe<TextTranslationEntityResponse>` |
| `textTranslations` | `Maybe<TextTranslationEntityResponseCollection>` |
| `tikunolam` | `Maybe<TikunolamEntityResponse>` |
| `tikunolams` | `Maybe<TikunolamEntityResponseCollection>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `timegramas` | `Maybe<TimegramaEntityResponseCollection>` |
| `timer` | `Maybe<TimerEntityResponse>` |
| `timers` | `Maybe<TimerEntityResponseCollection>` |
| `tosplit` | `Maybe<TosplitEntityResponse>` |
| `tosplits` | `Maybe<TosplitEntityResponseCollection>` |
| `translate` | `Maybe<TranslateEntityResponse>` |
| `translates` | `Maybe<TranslateEntityResponseCollection>` |
| `uploadFile` | `Maybe<UploadFileEntityResponse>` |
| `uploadFiles` | `Maybe<UploadFileEntityResponseCollection>` |
| `uploadFolder` | `Maybe<UploadFolderEntityResponse>` |
| `uploadFolders` | `Maybe<UploadFolderEntityResponseCollection>` |
| `userKey` | `Maybe<UserKeyEntityResponse>` |
| `userKeys` | `Maybe<UserKeyEntityResponseCollection>` |
| `usersPermissionsRole` | `Maybe<UsersPermissionsRoleEntityResponse>` |
| `usersPermissionsRoles` | `Maybe<UsersPermissionsRoleEntityResponseCollection>` |
| `usersPermissionsUser` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `usersPermissionsUsers` | `Maybe<UsersPermissionsUserEntityResponseCollection>` |
| `vallue` | `Maybe<VallueEntityResponse>` |
| `vallues` | `Maybe<VallueEntityResponseCollection>` |
| `vote` | `Maybe<VoteEntityResponse>` |
| `votes` | `Maybe<VoteEntityResponseCollection>` |
| `want` | `Maybe<WantEntityResponse>` |
| `wants` | `Maybe<WantEntityResponseCollection>` |
| `welcomTop` | `Maybe<WelcomTopEntityResponse>` |
| `welcomTops` | `Maybe<WelcomTopEntityResponseCollection>` |
| `whatandwhy` | `Maybe<WhatandwhyEntityResponse>` |
| `workWay` | `Maybe<WorkWayEntityResponse>` |
| `workWays` | `Maybe<WorkWayEntityResponseCollection>` |
| `yat` | `Maybe<YatEntityResponse>` |
| `yats` | `Maybe<YatEntityResponseCollection>` |
| `zohar` | `Maybe<ZoharEntityResponse>` |
| `zohars` | `Maybe<ZoharEntityResponseCollection>` |

### Ratson
| Field | Type |
|-------|------|
| `access_mode` | `Maybe<Enum_Ratson_Access_Mode>` |
| `age_group` | `Maybe<Scalars['String']['output']>` |
| `aggregation_opt_out` | `Maybe<Scalars['Boolean']['output']>` |
| `ai_meta` | `Maybe<Scalars['JSON']['output']>` |
| `allowJoin` | `Maybe<Scalars['Boolean']['output']>` |
| `assistant_sessions` | `Maybe<AssistantSessionRelationResponseCollection>` |
| `bounti` | `Maybe<Scalars['Boolean']['output']>` |
| `categories` | `Maybe<CategoryRelationResponseCollection>` |
| `chat_forum` | `Maybe<ForumEntityResponse>` |
| `claimed_at` | `Maybe<Scalars['DateTime']['output']>` |
| `consensusRule` | `Maybe<Enum_Ratson_Consensusrule>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `derivedComplexMatanot` | `Maybe<MatanotEntityResponse>` |
| `desc` | `Maybe<Scalars['String']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `extracted_missions` | `Maybe<Array<Maybe<ComponentNewExtractedMissions>>>` |
| `extracted_resources` | `Maybe<Array<Maybe<ComponentNewExtractedResources>>>` |
| `finnishDate` | `Maybe<Scalars['DateTime']['output']>` |
| `frequency` | `Maybe<Scalars['String']['output']>` |
| `fulfilled` | `Maybe<Scalars['Boolean']['output']>` |
| `fulfillment_score` | `Maybe<Scalars['Float']['output']>` |
| `guestView` | `Maybe<Scalars['Boolean']['output']>` |
| `isOnline` | `Maybe<Scalars['Boolean']['output']>` |
| `joinDeadline` | `Maybe<Scalars['DateTime']['output']>` |
| `joinKind` | `Maybe<Enum_Ratson_Joinkind>` |
| `language` | `Maybe<Scalars['String']['output']>` |
| `last_matched_at` | `Maybe<Scalars['DateTime']['output']>` |
| `lat` | `Maybe<Scalars['Float']['output']>` |
| `link` | `Maybe<Scalars['String']['output']>` |
| `lng` | `Maybe<Scalars['Float']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<RatsonRelationResponseCollection>` |
| `location` | `Maybe<Array<Maybe<ComponentNewLocation>>>` |
| `location_hint` | `Maybe<Scalars['String']['output']>` |
| `lockedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `logo` | `Maybe<UploadFileEntityResponse>` |
| `longDes` | `Maybe<Scalars['String']['output']>` |
| `maagad` | `Maybe<MaagadEntityResponse>` |
| `mashaabims` | `Maybe<MashaabimRelationResponseCollection>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `matanots_offered` | `Maybe<MatanotRelationResponseCollection>` |
| `maxJoiners` | `Maybe<Scalars['Int']['output']>` |
| `minJoiners` | `Maybe<Scalars['Int']['output']>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `offer_email_lock` | `Maybe<Scalars['String']['output']>` |
| `offer_expires_at` | `Maybe<Scalars['DateTime']['output']>` |
| `offer_link_at` | `Maybe<Scalars['DateTime']['output']>` |
| `offer_recipient_hint` | `Maybe<Scalars['String']['output']>` |
| `offered_by` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `offered_by_project` | `Maybe<ProjectEntityResponse>` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `partialConsensusFallback` | `Maybe<Enum_Ratson_Partialconsensusfallback>` |
| `pics` | `Maybe<UploadFileRelationResponseCollection>` |
| `pinecone_id` | `Maybe<Scalars['String']['output']>` |
| `pricingTrack` | `Maybe<Enum_Ratson_Pricingtrack>` |
| `process` | `Maybe<PartofEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `radius` | `Maybe<Scalars['Long']['output']>` |
| `ratson_match_jobs` | `Maybe<RatsonMatchJobRelationResponseCollection>` |
| `ratson_proposals` | `Maybe<RatsonProposalRelationResponseCollection>` |
| `ratson_shares` | `Maybe<RatsonShareRelationResponseCollection>` |
| `restime` | `Maybe<Enum_Ratson_Restime>` |
| `share_status` | `Maybe<Enum_Ratson_Share_Status>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `startDate` | `Maybe<Scalars['DateTime']['output']>` |
| `status_ratson` | `Maybe<Enum_Ratson_Status_Ratson>` |
| `sub_category` | `Maybe<Scalars['String']['output']>` |
| `terms_digest` | `Maybe<Scalars['String']['output']>` |
| `totalbounti` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `vallues` | `Maybe<VallueRelationResponseCollection>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |
| `willingnessModel` | `Maybe<Enum_Ratson_Willingnessmodel>` |

### RatsonMatchJob
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `error` | `Maybe<Scalars['String']['output']>` |
| `finished_at` | `Maybe<Scalars['DateTime']['output']>` |
| `mode` | `Maybe<Enum_Ratsonmatchjob_Mode>` |
| `proposals_created` | `Maybe<Scalars['Int']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `started_at` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### RatsonProposal
| Field | Type |
|-------|------|
| `auto_generated` | `Maybe<Scalars['Boolean']['output']>` |
| `covered_missions` | `Maybe<Array<Maybe<ComponentNewCoveredMissions>>>` |
| `covered_resources` | `Maybe<Array<Maybe<ComponentNewCoveredResources>>>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `final_breakdown` | `Maybe<Scalars['JSON']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `hidden_by_wisher` | `Maybe<Scalars['Boolean']['output']>` |
| `kind` | `Maybe<Enum_Ratsonproposal_Kind>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `match_score` | `Maybe<Scalars['Float']['output']>` |
| `negos` | `Maybe<NegoRelationResponseCollection>` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `pricingTrack` | `Maybe<Enum_Ratsonproposal_Pricingtrack>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `proposer_users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `ratson_willingness_entry` | `Maybe<Array<Maybe<ComponentNewWillingnessEntries>>>` |
| `sheirutpends` | `Maybe<SheirutpendRelationResponseCollection>` |
| `status_proposal` | `Maybe<Enum_Ratsonproposal_Status_Proposal>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `tosplits` | `Maybe<TosplitRelationResponseCollection>` |
| `total_price` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |

### RatsonShare
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `halukas` | `Maybe<HalukaRelationResponseCollection>` |
| `joinedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `leftAt` | `Maybe<Scalars['DateTime']['output']>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `maxContribution` | `Maybe<Scalars['Float']['output']>` |
| `notificationsOn` | `Maybe<Scalars['Boolean']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `role` | `Maybe<Enum_Ratsonshare_Role>` |
| `signedVersion` | `Maybe<Scalars['String']['output']>` |
| `status_share` | `Maybe<Enum_Ratsonshare_Status_Share>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ResourceBooking
| Field | Type |
|-------|------|
| `cancelReason` | `Maybe<Enum_Resourcebooking_Cancelreason>` |
| `consumer_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `end` | `Maybe<Scalars['DateTime']['output']>` |
| `holdExpiresAt` | `Maybe<Scalars['DateTime']['output']>` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `mashaabim` | `Maybe<MashaabimEntityResponse>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `owner` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `quantity` | `Maybe<Scalars['Float']['output']>` |
| `rikmash` | `Maybe<RikmashEntityResponse>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `source` | `Maybe<Enum_Resourcebooking_Source>` |
| `sp` | `Maybe<SpEntityResponse>` |
| `start` | `Scalars['DateTime']['output']` |
| `status` | `Maybe<Enum_Resourcebooking_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ResponseCollectionMeta
| Field | Type |
|-------|------|
| `pagination` | `Pagination` |

### Richtext
| Field | Type |
|-------|------|
| `bg` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `desc` | `Maybe<Scalars['JSON']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<RichtextRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### RikmaEvent
| Field | Type |
|-------|------|
| `afterUrl` | `Maybe<Scalars['String']['output']>` |
| `agenda` | `Maybe<Array<Maybe<ComponentEventsAgendaItem>>>` |
| `audience` | `Maybe<Scalars['String']['output']>` |
| `consentText` | `Maybe<Scalars['String']['output']>` |
| `cover` | `Maybe<UploadFileEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdByUser` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `faq` | `Maybe<Array<Maybe<ComponentEventsFaqItem>>>` |
| `form` | `Maybe<Scalars['JSON']['output']>` |
| `hosts` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `kind` | `Maybe<Enum_Rikmaevent_Kind>` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `lifecycle` | `Maybe<Enum_Rikmaevent_Lifecycle>` |
| `outcomes` | `Maybe<Scalars['String']['output']>` |
| `project` | `ProjectEntityResponse` |
| `publishedOn` | `Maybe<Scalars['DateTime']['output']>` |
| `registrations` | `Maybe<EventRegistrationRelationResponseCollection>` |
| `sessions` | `Maybe<Array<Maybe<ComponentEventsSession>>>` |
| `slug` | `Scalars['String']['output']` |
| `status` | `Maybe<Enum_Rikmaevent_Status>` |
| `tagline` | `Maybe<Scalars['String']['output']>` |
| `title` | `Scalars['String']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### RikmaStake
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `endedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `host` | `Maybe<ProjectEntityResponse>` |
| `partner` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `startedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Enum_Rikmastake_Status>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Rikmash
| Field | Type |
|-------|------|
| `agprice` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cyclesCount` | `Maybe<Scalars['Int']['output']>` |
| `deliveries` | `Maybe<Array<Maybe<ComponentProjectsDeliveries>>>` |
| `firstDeliveryAt` | `Maybe<Scalars['DateTime']['output']>` |
| `haamadas` | `Maybe<HaamadaRelationResponseCollection>` |
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `isMust` | `Maybe<Scalars['Boolean']['output']>` |
| `isYesod` | `Maybe<Scalars['Boolean']['output']>` |
| `kindOf` | `Maybe<Enum_Rikmash_Kindof>` |
| `lastDeliveryAt` | `Maybe<Scalars['DateTime']['output']>` |
| `maaps` | `Maybe<MaapRelationResponseCollection>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `owner_project` | `Maybe<ProjectEntityResponse>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quantityDelivered` | `Maybe<Scalars['Float']['output']>` |
| `sp` | `Maybe<SpEntityResponse>` |
| `spnot` | `Maybe<Scalars['String']['output']>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualef` | `Maybe<Scalars['DateTime']['output']>` |
| `summary` | `Maybe<Scalars['String']['output']>` |
| `total` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### RosterPeriod
| Field | Type |
|-------|------|
| `assignments` | `Maybe<ShiftAssignmentRelationResponseCollection>` |
| `closedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `closesAt` | `Scalars['DateTime']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `draftedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `end` | `Scalars['DateTime']['output']` |
| `holes` | `Maybe<Scalars['Int']['output']>` |
| `periodKey` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `quotaSnapshot` | `Maybe<Scalars['JSON']['output']>` |
| `seed` | `Maybe<Scalars['String']['output']>` |
| `shift_plan` | `Maybe<ShiftPlanEntityResponse>` |
| `shifts` | `Maybe<ShiftRelationResponseCollection>` |
| `start` | `Scalars['DateTime']['output']` |
| `state` | `Maybe<Enum_Rosterperiod_State>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Sale
| Field | Type |
|-------|------|
| `confirmedBy` | `Maybe<Enum_Sale_Confirmedby>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `customer` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `customerAmount` | `Maybe<Scalars['Float']['output']>` |
| `customerRef` | `Maybe<Scalars['String']['output']>` |
| `customerReportedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleEnd` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleStart` | `Maybe<Scalars['DateTime']['output']>` |
| `date` | `Maybe<Scalars['DateTime']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `externalId` | `Maybe<Scalars['String']['output']>` |
| `finishDate` | `Maybe<Scalars['DateTime']['output']>` |
| `holderDecidedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `holderStatus` | `Maybe<Enum_Sale_Holderstatus>` |
| `in` | `Maybe<Scalars['Float']['output']>` |
| `isDonation` | `Maybe<Scalars['Boolean']['output']>` |
| `isMonterActive` | `Maybe<Scalars['Boolean']['output']>` |
| `isSiteShareIncome` | `Maybe<Scalars['Boolean']['output']>` |
| `isStakeIncome` | `Maybe<Scalars['Boolean']['output']>` |
| `listPrice` | `Maybe<Scalars['Float']['output']>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `monters` | `Maybe<MonterRelationResponseCollection>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `order` | `Maybe<OrderEntityResponse>` |
| `pending` | `Maybe<Scalars['Boolean']['output']>` |
| `product_variant` | `Maybe<ProductVariantEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `promotion` | `Maybe<PromotionEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `receivedConfirmedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `recurring` | `Maybe<Scalars['Boolean']['output']>` |
| `recurringSales` | `Maybe<SaleRelationResponseCollection>` |
| `recurringSource` | `Maybe<SaleEntityResponse>` |
| `reporter` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `source` | `Maybe<Enum_Sale_Source>` |
| `source_project` | `Maybe<ProjectEntityResponse>` |
| `splited` | `Scalars['Boolean']['output']` |
| `startDate` | `Maybe<Scalars['DateTime']['output']>` |
| `tosplits` | `Maybe<TosplitRelationResponseCollection>` |
| `unit` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### SealedEnvelope
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `envelopeId` | `Scalars['String']['output']` |
| `payload` | `Scalars['JSON']['output']` |
| `spaceId` | `Scalars['String']['output']` |
| `ts` | `Maybe<Scalars['Long']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Seeder
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `finnish` | `Maybe<Scalars['DateTime']['output']>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Sheirut
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `askwants` | `Maybe<AskwantRelationResponseCollection>` |
| `categories` | `Maybe<CategoryRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `equaliSplited` | `Maybe<Scalars['Boolean']['output']>` |
| `finnishDate` | `Maybe<Scalars['DateTime']['output']>` |
| `forums` | `Maybe<ForumRelationResponseCollection>` |
| `halukas` | `Maybe<HalukaRelationResponseCollection>` |
| `iCanGetMonay` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `iGotIt` | `Maybe<Scalars['Boolean']['output']>` |
| `iGotMoney` | `Maybe<Array<Maybe<ComponentProjectsIGotMoney>>>` |
| `iTransferMoney` | `Maybe<Scalars['Boolean']['output']>` |
| `iTransferedTo` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `isApruved` | `Maybe<Scalars['Boolean']['output']>` |
| `isItOnlyOneInProject` | `Maybe<Scalars['Boolean']['output']>` |
| `isSiteShareIncome` | `Maybe<Scalars['Boolean']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<SheirutRelationResponseCollection>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `moneyTransfered` | `Maybe<Scalars['Boolean']['output']>` |
| `monters` | `Maybe<MonterRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `oneTime` | `Maybe<Scalars['Boolean']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `pricingTrack` | `Maybe<Enum_Sheirut_Pricingtrack>` |
| `productExepted` | `Maybe<Scalars['Boolean']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `quant` | `Maybe<Scalars['Float']['output']>` |
| `receipt_decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `sheirut_fulfillments` | `Maybe<SheirutFulfillmentRelationResponseCollection>` |
| `sheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `site_share_contributions` | `Maybe<SiteShareContributionRelationResponseCollection>` |
| `source_project` | `Maybe<ProjectEntityResponse>` |
| `source_proposals` | `Maybe<RatsonRelationResponseCollection>` |
| `source_tosplit` | `Maybe<TosplitEntityResponse>` |
| `startDate` | `Maybe<Scalars['DateTime']['output']>` |
| `total` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `wants` | `Maybe<WantRelationResponseCollection>` |
| `weFinnish` | `Maybe<VoteRelationResponseCollection>` |

### SheirutFulfillment
| Field | Type |
|-------|------|
| `agreedPrice` | `Maybe<Scalars['Float']['output']>` |
| `atCostEntries` | `Maybe<Array<Maybe<ComponentProjectsAtCostEntry>>>` |
| `cmdm` | `Maybe<Array<Maybe<ComponentProjectsConsumedMashabetahalichDeliveries>>>` |
| `consumedMissionHours` | `Maybe<Array<Maybe<ComponentProjectsConsumedMissionHours>>>` |
| `consumedOpenMU` | `Maybe<Array<Maybe<ComponentProjectsConsumedOpenMu>>>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `createdMaaps` | `Maybe<MaapEntityResponse>` |
| `createdMissions` | `Maybe<MesimabetahalichEntityResponse>` |
| `createdPmashes` | `Maybe<PmashEntityResponse>` |
| `maagad_offer` | `Maybe<MaagadOfferEntityResponse>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `participants` | `Maybe<Scalars['Int']['output']>` |
| `process` | `Maybe<PartofEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quantity` | `Maybe<Scalars['Float']['output']>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `status_process` | `Maybe<Enum_Sheirutfulfillment_Status_Process>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Sheirutnego
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `finnishDate` | `Maybe<Scalars['DateTime']['output']>` |
| `isOriginal` | `Maybe<Scalars['Boolean']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `quant` | `Maybe<Scalars['Float']['output']>` |
| `sheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `startDate` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Sheirutpend
| Field | Type |
|-------|------|
| `appruved` | `Maybe<Scalars['Boolean']['output']>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `buyerEmail` | `Maybe<Scalars['String']['output']>` |
| `buyerName` | `Maybe<Scalars['String']['output']>` |
| `buyerPhone` | `Maybe<Scalars['String']['output']>` |
| `conditional` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `departure_bom` | `Maybe<Scalars['Boolean']['output']>` |
| `finnishDate` | `Maybe<Scalars['DateTime']['output']>` |
| `forum` | `Maybe<ForumEntityResponse>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<SheirutpendRelationResponseCollection>` |
| `maagad_offer` | `Maybe<MaagadOfferEntityResponse>` |
| `matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `order` | `Maybe<OrderEntityResponse>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `quant` | `Maybe<Scalars['Float']['output']>` |
| `ratson_proposal` | `Maybe<RatsonProposalEntityResponse>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `sheirutnegos` | `Maybe<SheirutnegoRelationResponseCollection>` |
| `source` | `Maybe<Enum_Sheirutpend_Source>` |
| `startDate` | `Maybe<Scalars['DateTime']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `total` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### Shift
| Field | Type |
|-------|------|
| `assignments` | `Maybe<ShiftAssignmentRelationResponseCollection>` |
| `availabilities` | `Maybe<ShiftAvailabilityRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `end` | `Scalars['DateTime']['output']` |
| `need` | `Maybe<Scalars['Int']['output']>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `roster_period` | `Maybe<RosterPeriodEntityResponse>` |
| `shift_plan` | `Maybe<ShiftPlanEntityResponse>` |
| `slotKey` | `Maybe<Scalars['String']['output']>` |
| `start` | `Scalars['DateTime']['output']` |
| `state` | `Maybe<Enum_Shift_State>` |
| `tafkidim` | `Maybe<TafkidimEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### ShiftAssignment
| Field | Type |
|-------|------|
| `coveredFor` | `Maybe<ShiftAssignmentEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `rank` | `Scalars['Int']['output']` |
| `reason` | `Maybe<Scalars['String']['output']>` |
| `releaseReason` | `Maybe<Scalars['String']['output']>` |
| `releasedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `roster_period` | `Maybe<RosterPeriodEntityResponse>` |
| `shift` | `Maybe<ShiftEntityResponse>` |
| `shift_plan` | `Maybe<ShiftPlanEntityResponse>` |
| `source` | `Maybe<Enum_Shiftassignment_Source>` |
| `state` | `Maybe<Enum_Shiftassignment_State>` |
| `timer` | `Maybe<TimerEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ShiftAvailability
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `declKey` | `Maybe<Scalars['String']['output']>` |
| `declaredAt` | `Scalars['DateTime']['output']` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `prefRank` | `Maybe<Scalars['Int']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `shift` | `Maybe<ShiftEntityResponse>` |
| `shift_plan` | `Maybe<ShiftPlanEntityResponse>` |
| `stance` | `Enum_Shiftavailability_Stance` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ShiftPlan
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `balanceCache` | `Maybe<Scalars['JSON']['output']>` |
| `carryDecay` | `Maybe<Scalars['Float']['output']>` |
| `closeOffsetHours` | `Maybe<Scalars['Int']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleDays` | `Maybe<Scalars['Int']['output']>` |
| `declareOpenDays` | `Maybe<Scalars['Int']['output']>` |
| `draftWindowHours` | `Maybe<Scalars['Int']['output']>` |
| `fairness` | `Maybe<Enum_Shiftplan_Fairness>` |
| `horizonDays` | `Maybe<Scalars['Int']['output']>` |
| `lifecycle` | `Maybe<Enum_Shiftplan_Lifecycle>` |
| `maxBackups` | `Maybe<Scalars['Int']['output']>` |
| `minRestHours` | `Maybe<Scalars['Int']['output']>` |
| `mission` | `Maybe<MissionEntityResponse>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `pattern` | `Maybe<Scalars['JSON']['output']>` |
| `pendm` | `Maybe<PendmEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `roster_periods` | `Maybe<RosterPeriodRelationResponseCollection>` |
| `shifts` | `Maybe<ShiftRelationResponseCollection>` |
| `status` | `Maybe<Enum_Shiftplan_Status>` |
| `timezone` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Sidur
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `lemi` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### SiteReport
| Field | Type |
|-------|------|
| `context` | `Maybe<Scalars['JSON']['output']>` |
| `contextUntil` | `Maybe<Scalars['DateTime']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `page` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Enum_Sitereport_Status>` |
| `type` | `Maybe<Enum_Sitereport_Type>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `userEmail` | `Maybe<Scalars['String']['output']>` |
| `userId` | `Maybe<Scalars['String']['output']>` |
| `userName` | `Maybe<Scalars['String']['output']>` |

### SiteShareContribution
| Field | Type |
|-------|------|
| `amount` | `Maybe<Scalars['Float']['output']>` |
| `basisAmount` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `des_status` | `Maybe<Enum_Sitesharecontribution_Des_Status>` |
| `direction` | `Maybe<Enum_Sitesharecontribution_Direction>` |
| `haluka` | `Maybe<HalukaEntityResponse>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `proposedAmount` | `Maybe<Scalars['Float']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `reason` | `Maybe<Scalars['String']['output']>` |
| `recive_project` | `Maybe<ProjectEntityResponse>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `tosplit` | `Maybe<TosplitEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Skill
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<SkillRelationResponseCollection>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `skillName` | `Scalars['String']['output']` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |

### Solution
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `deas` | `Maybe<DeaRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Sp
| Field | Type |
|-------|------|
| `archived` | `Scalars['Boolean']['output']` |
| `askms` | `Maybe<AskmRelationResponseCollection>` |
| `availability` | `Maybe<Enum_Sp_Availability>` |
| `capacity` | `Maybe<Scalars['Int']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `declinedm` | `Maybe<OpenMashaabimEntityResponse>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `fdate` | `Maybe<Scalars['DateTime']['output']>` |
| `granularity` | `Maybe<Enum_Sp_Granularity>` |
| `kindOf` | `Maybe<Enum_Sp_Kindof>` |
| `leadTimeHours` | `Maybe<Scalars['Int']['output']>` |
| `linkto` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<SpRelationResponseCollection>` |
| `location` | `Maybe<ComponentNewLocation>` |
| `maaps` | `Maybe<MaapRelationResponseCollection>` |
| `mashaabim` | `Maybe<MashaabimEntityResponse>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `mode` | `Maybe<ModeEntityResponse>` |
| `myp` | `Maybe<Scalars['Float']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `offerScope` | `Maybe<Enum_Sp_Offerscope>` |
| `openask` | `Maybe<OpenMashaabimEntityResponse>` |
| `panui` | `Maybe<Scalars['Boolean']['output']>` |
| `pics` | `Maybe<UploadFileRelationResponseCollection>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `resource_bookings` | `Maybe<ResourceBookingRelationResponseCollection>` |
| `rikmash` | `Maybe<RikmashEntityResponse>` |
| `sdate` | `Maybe<Scalars['DateTime']['output']>` |
| `splited` | `Maybe<Scalars['Boolean']['output']>` |
| `spnot` | `Maybe<Scalars['String']['output']>` |
| `unit` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `yat` | `Maybe<YatEntityResponse>` |

### SpaceDoc
| Field | Type |
|-------|------|
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `body` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `file` | `Maybe<UploadFileEntityResponse>` |
| `fileName` | `Maybe<Scalars['String']['output']>` |
| `folder` | `Maybe<Scalars['String']['output']>` |
| `kind` | `Maybe<Enum_Spacedoc_Kind>` |
| `mime` | `Maybe<Scalars['String']['output']>` |
| `name` | `Scalars['String']['output']` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `sha256` | `Maybe<Scalars['String']['output']>` |
| `showTo` | `Maybe<Enum_Spacedoc_Showto>` |
| `size` | `Maybe<Scalars['Int']['output']>` |
| `storageKey` | `Maybe<Scalars['String']['output']>` |
| `tafkidim` | `Maybe<TafkidimEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `uploadedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `url` | `Maybe<Scalars['String']['output']>` |

### StipendPayment
| Field | Type |
|-------|------|
| `amount` | `Maybe<Scalars['Float']['output']>` |
| `confirmedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `confirmedBy` | `Maybe<Enum_Stipendpayment_Confirmedby>` |
| `costShare` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleEnd` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleStart` | `Maybe<Scalars['DateTime']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `equityCredit` | `Maybe<Scalars['Float']['output']>` |
| `equityDebit` | `Maybe<Scalars['Float']['output']>` |
| `equityMultiplier` | `Maybe<Scalars['Float']['output']>` |
| `funder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `haluka` | `Maybe<HalukaEntityResponse>` |
| `hours` | `Maybe<Scalars['Float']['output']>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `mode` | `Maybe<Enum_Stipendpayment_Mode>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `recipient` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `repaid` | `Maybe<Scalars['Float']['output']>` |
| `status` | `Maybe<Enum_Stipendpayment_Status>` |
| `stipendRate` | `Maybe<Scalars['Float']['output']>` |
| `stipend_pledge` | `Maybe<StipendPledgeEntityResponse>` |
| `stipend_program` | `Maybe<StipendProgramEntityResponse>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### StipendPledge
| Field | Type |
|-------|------|
| `costShare` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cycleSize` | `Maybe<Scalars['Int']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `end` | `Maybe<Scalars['DateTime']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `equityMultiplier` | `Maybe<Scalars['Float']['output']>` |
| `funder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `initiatedBy` | `Maybe<Enum_Stipendpledge_Initiatedby>` |
| `lastSettledAt` | `Maybe<Scalars['DateTime']['output']>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `mode` | `Maybe<Enum_Stipendpledge_Mode>` |
| `monthlyCap` | `Maybe<Scalars['Float']['output']>` |
| `noticeCycles` | `Maybe<Scalars['Int']['output']>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `paidTotal` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `proposedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `recipient` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `recourse` | `Maybe<Enum_Stipendpledge_Recourse>` |
| `revenueTrigger` | `Maybe<Scalars['Float']['output']>` |
| `scope` | `Maybe<Enum_Stipendpledge_Scope>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Enum_Stipendpledge_Status>` |
| `stipendRate` | `Maybe<Scalars['Float']['output']>` |
| `stipend_payments` | `Maybe<StipendPaymentRelationResponseCollection>` |
| `stipend_program` | `Maybe<StipendProgramEntityResponse>` |
| `totalCap` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### StipendProgram
| Field | Type |
|-------|------|
| `costShare` | `Maybe<Scalars['Float']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `end` | `Maybe<Scalars['DateTime']['output']>` |
| `entryCurrency` | `Maybe<Scalars['String']['output']>` |
| `entryRate` | `Maybe<Scalars['Float']['output']>` |
| `equityMultiplier` | `Maybe<Scalars['Float']['output']>` |
| `funder` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `mode` | `Maybe<Enum_Stipendprogram_Mode>` |
| `monthlyCap` | `Maybe<Scalars['Float']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `open_mashaabims` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `proposedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `revenueTrigger` | `Maybe<Scalars['Float']['output']>` |
| `scope` | `Maybe<Enum_Stipendprogram_Scope>` |
| `seekingFunder` | `Maybe<Scalars['Boolean']['output']>` |
| `spent` | `Maybe<Scalars['Float']['output']>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `status` | `Maybe<Enum_Stipendprogram_Status>` |
| `stipendRate` | `Maybe<Scalars['Float']['output']>` |
| `stipend_payments` | `Maybe<StipendPaymentRelationResponseCollection>` |
| `stipend_pledges` | `Maybe<StipendPledgeRelationResponseCollection>` |
| `totalCap` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Tafkidim
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `finnished_missions` | `Maybe<FinnishedMissionRelationResponseCollection>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<TafkidimRelationResponseCollection>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `roleDescription` | `Scalars['String']['output']` |
| `skills` | `Maybe<SkillRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |

### TextTranslation
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `engine` | `Maybe<Enum_Texttranslation_Engine>` |
| `firstSeenOn` | `Maybe<Scalars['String']['output']>` |
| `hash` | `Scalars['String']['output']` |
| `hits` | `Maybe<Scalars['Int']['output']>` |
| `key` | `Scalars['String']['output']` |
| `mode` | `Maybe<Enum_Texttranslation_Mode>` |
| `model` | `Maybe<Scalars['String']['output']>` |
| `quality` | `Maybe<Enum_Texttranslation_Quality>` |
| `source` | `Maybe<Scalars['String']['output']>` |
| `srcLang` | `Enum_Texttranslation_Srclang` |
| `text` | `Maybe<Scalars['String']['output']>` |
| `tgtLang` | `Enum_Texttranslation_Tgtlang` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Tikunolam
| Field | Type |
|-------|------|
| `amort` | `Maybe<Scalars['String']['output']>` |
| `amortf` | `Maybe<Scalars['String']['output']>` |
| `amorth` | `Maybe<Scalars['String']['output']>` |
| `amorts` | `Maybe<Scalars['String']['output']>` |
| `amortt` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `email` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<TikunolamRelationResponseCollection>` |
| `more` | `Maybe<Scalars['String']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Timegrama
| Field | Type |
|-------|------|
| `act` | `Maybe<ActEntityResponse>` |
| `actt` | `Maybe<ActtEntityResponse>` |
| `ask` | `Maybe<AskEntityResponse>` |
| `askm` | `Maybe<AskmEntityResponse>` |
| `askwant` | `Maybe<AskwantEntityResponse>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `date` | `Maybe<Scalars['DateTime']['output']>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `done` | `Maybe<Scalars['Boolean']['output']>` |
| `finiapruval` | `Maybe<FiniapruvalEntityResponse>` |
| `haluka` | `Maybe<HalukaEntityResponse>` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `matanot` | `Maybe<MatanotEntityResponse>` |
| `matanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `open_mission` | `Maybe<OpenMissionEntityResponse>` |
| `pendm` | `Maybe<PendmEntityResponse>` |
| `pmash` | `Maybe<PmashEntityResponse>` |
| `ratson_proposal` | `Maybe<RatsonProposalEntityResponse>` |
| `roster_period` | `Maybe<RosterPeriodEntityResponse>` |
| `sheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `stipend_payment` | `Maybe<StipendPaymentEntityResponse>` |
| `timer` | `Maybe<TimerEntityResponse>` |
| `tosplit` | `Maybe<TosplitEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `whatami` | `Maybe<Scalars['String']['output']>` |

### Timer
| Field | Type |
|-------|------|
| `activeMesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `appruved` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `finiapruvals` | `Maybe<FiniapruvalRelationResponseCollection>` |
| `finnish` | `Maybe<Scalars['DateTime']['output']>` |
| `forApruve` | `Maybe<Scalars['Boolean']['output']>` |
| `isActive` | `Maybe<Scalars['Boolean']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<TimerRelationResponseCollection>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `rate` | `Maybe<Scalars['Float']['output']>` |
| `saveFiles` | `Maybe<UploadFileRelationResponseCollection>` |
| `saveLinks` | `Maybe<Scalars['String']['output']>` |
| `saveText` | `Maybe<Scalars['String']['output']>` |
| `saved` | `Maybe<Scalars['Boolean']['output']>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `timers` | `Maybe<Array<Maybe<ComponentNewTimes>>>` |
| `totalHours` | `Maybe<Scalars['Float']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |

### Tosplit
| Field | Type |
|-------|------|
| `closesAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cover` | `Maybe<Scalars['JSON']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `finished` | `Maybe<Scalars['Boolean']['output']>` |
| `halukas` | `Maybe<HalukaRelationResponseCollection>` |
| `hervachti` | `Maybe<Array<Maybe<ComponentProjectsHervachti>>>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<TosplitRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `planState` | `Maybe<Enum_Tosplit_Planstate>` |
| `prectentage` | `Maybe<Scalars['Float']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratson_proposal` | `Maybe<RatsonProposalEntityResponse>` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `siteShareHalukas` | `Maybe<HalukaRelationResponseCollection>` |
| `site_share_contributions` | `Maybe<SiteShareContributionRelationResponseCollection>` |
| `split_origin` | `Maybe<Enum_Tosplit_Split_Origin>` |
| `timegrama` | `Maybe<TimegramaEntityResponse>` |
| `trigger` | `Maybe<Enum_Tosplit_Trigger>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |
| `whynow` | `Maybe<Scalars['String']['output']>` |

### Translate
| Field | Type |
|-------|------|
| `amort` | `Maybe<Scalars['String']['output']>` |
| `amortf` | `Maybe<Scalars['String']['output']>` |
| `amorth` | `Maybe<Scalars['String']['output']>` |
| `amorts` | `Maybe<Scalars['String']['output']>` |
| `amortt` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `email` | `Maybe<Scalars['String']['output']>` |
| `from` | `Maybe<Scalars['String']['output']>` |
| `lang` | `Maybe<Scalars['String']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### UploadFile
| Field | Type |
|-------|------|
| `alternativeText` | `Maybe<Scalars['String']['output']>` |
| `caption` | `Maybe<Scalars['String']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ext` | `Maybe<Scalars['String']['output']>` |
| `formats` | `Maybe<Scalars['JSON']['output']>` |
| `hash` | `Scalars['String']['output']` |
| `height` | `Maybe<Scalars['Int']['output']>` |
| `mime` | `Scalars['String']['output']` |
| `name` | `Scalars['String']['output']` |
| `previewUrl` | `Maybe<Scalars['String']['output']>` |
| `provider` | `Scalars['String']['output']` |
| `provider_metadata` | `Maybe<Scalars['JSON']['output']>` |
| `related` | `Maybe<Array<Maybe<GenericMorph>>>` |
| `size` | `Scalars['Float']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `url` | `Scalars['String']['output']` |
| `width` | `Maybe<Scalars['Int']['output']>` |

### UploadFolder
| Field | Type |
|-------|------|
| `children` | `Maybe<UploadFolderRelationResponseCollection>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `files` | `Maybe<UploadFileRelationResponseCollection>` |
| `name` | `Scalars['String']['output']` |
| `parent` | `Maybe<UploadFolderEntityResponse>` |
| `path` | `Scalars['String']['output']` |
| `pathId` | `Scalars['Int']['output']` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### UserKey
| Field | Type |
|-------|------|
| `addedAt` | `Maybe<Scalars['Long']['output']>` |
| `algo` | `Scalars['String']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `devicePubB64` | `Scalars['String']['output']` |
| `label` | `Maybe<Scalars['String']['output']>` |
| `payload` | `Scalars['JSON']['output']` |
| `revokedAt` | `Maybe<Scalars['Long']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `userId` | `Scalars['String']['output']` |

### UsersPermissionsCreateRolePayload
| Field | Type |
|-------|------|
| `ok` | `Scalars['Boolean']['output']` |

### UsersPermissionsDeleteRolePayload
| Field | Type |
|-------|------|
| `ok` | `Scalars['Boolean']['output']` |

### UsersPermissionsLoginPayload
| Field | Type |
|-------|------|
| `jwt` | `Maybe<Scalars['String']['output']>` |
| `user` | `UsersPermissionsMe` |

### UsersPermissionsMe
| Field | Type |
|-------|------|
| `blocked` | `Maybe<Scalars['Boolean']['output']>` |
| `confirmed` | `Maybe<Scalars['Boolean']['output']>` |
| `email` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `role` | `Maybe<UsersPermissionsMeRole>` |
| `username` | `Scalars['String']['output']` |

### UsersPermissionsMeRole
| Field | Type |
|-------|------|
| `description` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `name` | `Scalars['String']['output']` |
| `type` | `Maybe<Scalars['String']['output']>` |

### UsersPermissionsPasswordPayload
| Field | Type |
|-------|------|
| `ok` | `Scalars['Boolean']['output']` |

### UsersPermissionsPermission
| Field | Type |
|-------|------|
| `action` | `Scalars['String']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `role` | `Maybe<UsersPermissionsRoleEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### UsersPermissionsRole
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `description` | `Maybe<Scalars['String']['output']>` |
| `name` | `Scalars['String']['output']` |
| `permissions` | `Maybe<UsersPermissionsPermissionRelationResponseCollection>` |
| `type` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |

### UsersPermissionsUpdateRolePayload
| Field | Type |
|-------|------|
| `ok` | `Scalars['Boolean']['output']` |

### UsersPermissionsUser
| Field | Type |
|-------|------|
| `acts` | `Maybe<ActRelationResponseCollection>` |
| `actsVali` | `Maybe<ActRelationResponseCollection>` |
| `api_keys` | `Maybe<ApiKeyRelationResponseCollection>` |
| `arr1` | `Maybe<Scalars['JSON']['output']>` |
| `arrdate` | `Maybe<Scalars['DateTime']['output']>` |
| `askeds` | `Maybe<OpenMissionRelationResponseCollection>` |
| `askms` | `Maybe<AskmRelationResponseCollection>` |
| `asks` | `Maybe<AskRelationResponseCollection>` |
| `askwants` | `Maybe<AskwantRelationResponseCollection>` |
| `assistant_sessions` | `Maybe<AssistantSessionRelationResponseCollection>` |
| `autoTranslate` | `Maybe<Enum_Userspermissionsuser_Autotranslate>` |
| `auto_created_via` | `Maybe<Enum_Userspermissionsuser_Auto_Created_Via>` |
| `availability_pref` | `Maybe<Scalars['JSON']['output']>` |
| `bio` | `Maybe<Scalars['String']['output']>` |
| `blocked` | `Maybe<Scalars['Boolean']['output']>` |
| `chezin` | `Maybe<ChezinEntityResponse>` |
| `city` | `Maybe<Scalars['String']['output']>` |
| `confirmed` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `cuntries` | `Maybe<CuntryRelationResponseCollection>` |
| `currency` | `Maybe<Scalars['String']['output']>` |
| `cv_extracted_at` | `Maybe<Scalars['DateTime']['output']>` |
| `cv_extraction` | `Maybe<Scalars['JSON']['output']>` |
| `cv_url` | `Maybe<UploadFileRelationResponseCollection>` |
| `deals` | `Maybe<DealRelationResponseCollection>` |
| `declarationAt` | `Maybe<Scalars['DateTime']['output']>` |
| `declarationLang` | `Maybe<Scalars['String']['output']>` |
| `declarationVersion` | `Maybe<Scalars['String']['output']>` |
| `declined` | `Maybe<OpenMissionRelationResponseCollection>` |
| `declinedByP` | `Maybe<OpenMissionRelationResponseCollection>` |
| `declinedm` | `Maybe<OpenMashaabimRelationResponseCollection>` |
| `device_token` | `Maybe<Scalars['String']['output']>` |
| `discordlink` | `Maybe<Scalars['String']['output']>` |
| `discovery_pref` | `Maybe<DiscoveryPrefEntityResponse>` |
| `email` | `Scalars['String']['output']` |
| `fblink` | `Maybe<Scalars['String']['output']>` |
| `filtertags` | `Maybe<FiltertagRelationResponseCollection>` |
| `findableByAgents` | `Maybe<Scalars['Boolean']['output']>` |
| `finiapruvals` | `Maybe<FiniapruvalRelationResponseCollection>` |
| `finnished_missions` | `Maybe<FinnishedMissionRelationResponseCollection>` |
| `forum_last_seens` | `Maybe<ForumLastSeenRelationResponseCollection>` |
| `frd` | `Maybe<Enum_Userspermissionsuser_Frd>` |
| `free_person` | `Maybe<Scalars['Int']['output']>` |
| `githubId` | `Maybe<Scalars['String']['output']>` |
| `githubLinkedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `githubLogin` | `Maybe<Scalars['String']['output']>` |
| `githublink` | `Maybe<Scalars['String']['output']>` |
| `haamadas` | `Maybe<HaamadaRelationResponseCollection>` |
| `halukasend` | `Maybe<HalukaRelationResponseCollection>` |
| `halukasres` | `Maybe<HalukaRelationResponseCollection>` |
| `haskama` | `Maybe<Scalars['Long']['output']>` |
| `haskamac` | `Maybe<Scalars['Long']['output']>` |
| `haskamaz` | `Maybe<Scalars['Long']['output']>` |
| `hatzaas` | `Maybe<HatzaaRelationResponseCollection>` |
| `hervachti` | `Maybe<Scalars['Float']['output']>` |
| `hidePresence` | `Maybe<Scalars['Boolean']['output']>` |
| `iGotMOneyForSheirut` | `Maybe<SheirutRelationResponseCollection>` |
| `isSigned` | `Maybe<Scalars['Boolean']['output']>` |
| `lang` | `Maybe<Enum_Userspermissionsuser_Lang>` |
| `lat` | `Maybe<Scalars['Float']['output']>` |
| `levManualAlready` | `Maybe<Scalars['Boolean']['output']>` |
| `lng` | `Maybe<Scalars['Float']['output']>` |
| `location` | `Maybe<Array<Maybe<ComponentNewLocation>>>` |
| `machshirs` | `Maybe<MachshirRelationResponseCollection>` |
| `mashaabims` | `Maybe<MashaabimRelationResponseCollection>` |
| `mashabetahaliches` | `Maybe<MashabetahalichRelationResponseCollection>` |
| `matanot_recipe_missions` | `Maybe<MatanotRecipeMissionRelationResponseCollection>` |
| `matanot_recipe_resources` | `Maybe<MatanotRecipeResourceRelationResponseCollection>` |
| `match_suggestions` | `Maybe<MatchSuggestionRelationResponseCollection>` |
| `mesimabetahaliches` | `Maybe<MesimabetahalichRelationResponseCollection>` |
| `messages` | `Maybe<MessageRelationResponseCollection>` |
| `mission_offers` | `Maybe<MissionOfferRelationResponseCollection>` |
| `missions_i_can_do` | `Maybe<MissionRelationResponseCollection>` |
| `moachManualAlready` | `Maybe<Scalars['Boolean']['output']>` |
| `nameArabic` | `Maybe<Scalars['String']['output']>` |
| `nameCyrillic` | `Maybe<Scalars['String']['output']>` |
| `nameHebrew` | `Maybe<Scalars['String']['output']>` |
| `nameLatin` | `Maybe<Scalars['String']['output']>` |
| `nego_mashes` | `Maybe<NegoMashRelationResponseCollection>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `negotiations` | `Maybe<NegotiationRelationResponseCollection>` |
| `negotiationsIparticipante` | `Maybe<NegotiationRelationResponseCollection>` |
| `noMail` | `Maybe<Scalars['Boolean']['output']>` |
| `noMoachGuide` | `Maybe<Scalars['Boolean']['output']>` |
| `noOfHoursProject1` | `Maybe<Scalars['Float']['output']>` |
| `onboarding_status` | `Maybe<Enum_Userspermissionsuser_Onboarding_Status>` |
| `onboarding_track` | `Maybe<Enum_Userspermissionsuser_Onboarding_Track>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `opportunities` | `Maybe<OpportunityRelationResponseCollection>` |
| `orders_held` | `Maybe<OrderRelationResponseCollection>` |
| `outreach_received` | `Maybe<OutreachRelationResponseCollection>` |
| `outreach_sent` | `Maybe<OutreachRelationResponseCollection>` |
| `owned_matanots` | `Maybe<MatanotRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `pendmsforme` | `Maybe<PendmRelationResponseCollection>` |
| `personal_project` | `Maybe<ProjectEntityResponse>` |
| `pgishas` | `Maybe<PgishaRelationResponseCollection>` |
| `pgishasPendStrat` | `Maybe<PgishaRelationResponseCollection>` |
| `pgishauserpends` | `Maybe<PgishauserpendRelationResponseCollection>` |
| `pgishausers` | `Maybe<PgishauserRelationResponseCollection>` |
| `pledges` | `Maybe<PledgeRelationResponseCollection>` |
| `pmashes` | `Maybe<PmashRelationResponseCollection>` |
| `positionsAuthor` | `Maybe<PositionRelationResponseCollection>` |
| `preferCards` | `Maybe<Scalars['Boolean']['output']>` |
| `pricing_pref` | `Maybe<Scalars['JSON']['output']>` |
| `profilManualAlready` | `Maybe<Scalars['Boolean']['output']>` |
| `profilePic` | `Maybe<UploadFileEntityResponse>` |
| `project_plan_boards` | `Maybe<ProjectPlanBoardRelationResponseCollection>` |
| `projects_1s` | `Maybe<ProjectRelationResponseCollection>` |
| `provider` | `Maybe<Scalars['String']['output']>` |
| `radius` | `Maybe<Scalars['Long']['output']>` |
| `ratson_proposals` | `Maybe<RatsonProposalRelationResponseCollection>` |
| `ratson_shares` | `Maybe<RatsonShareRelationResponseCollection>` |
| `ratsons` | `Maybe<RatsonRelationResponseCollection>` |
| `ratsons_offered` | `Maybe<RatsonRelationResponseCollection>` |
| `resource_bookings` | `Maybe<ResourceBookingRelationResponseCollection>` |
| `rikmashes` | `Maybe<RikmashRelationResponseCollection>` |
| `rishonvesopen` | `Maybe<OpenMissionRelationResponseCollection>` |
| `role` | `Maybe<UsersPermissionsRoleEntityResponse>` |
| `sales` | `Maybe<SaleRelationResponseCollection>` |
| `sales_as_customer` | `Maybe<SaleRelationResponseCollection>` |
| `sales_reported` | `Maybe<SaleRelationResponseCollection>` |
| `sheirutnegos` | `Maybe<SheirutnegoRelationResponseCollection>` |
| `sheirutpends` | `Maybe<SheirutpendRelationResponseCollection>` |
| `sheiruts` | `Maybe<SheirutRelationResponseCollection>` |
| `sheiruts_iCanGetMonay` | `Maybe<SheirutRelationResponseCollection>` |
| `shekelsPerHoureProject1` | `Maybe<Scalars['Float']['output']>` |
| `site_share_contributions` | `Maybe<SiteShareContributionRelationResponseCollection>` |
| `skills` | `Maybe<SkillRelationResponseCollection>` |
| `socketId` | `Maybe<Scalars['String']['output']>` |
| `sphmin` | `Maybe<Scalars['Float']['output']>` |
| `sps` | `Maybe<SpRelationResponseCollection>` |
| `stipend_payments_funded` | `Maybe<StipendPaymentRelationResponseCollection>` |
| `stipend_payments_received` | `Maybe<StipendPaymentRelationResponseCollection>` |
| `stipend_pledges_funded` | `Maybe<StipendPledgeRelationResponseCollection>` |
| `stipend_pledges_received` | `Maybe<StipendPledgeRelationResponseCollection>` |
| `stipend_programs_funded` | `Maybe<StipendProgramRelationResponseCollection>` |
| `tafkidims` | `Maybe<TafkidimRelationResponseCollection>` |
| `telegramId` | `Maybe<Scalars['String']['output']>` |
| `timeForVid` | `Maybe<Scalars['DateTime']['output']>` |
| `timers` | `Maybe<TimerRelationResponseCollection>` |
| `twiterlink` | `Maybe<Scalars['String']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `username` | `Scalars['String']['output']` |
| `vallues` | `Maybe<VallueRelationResponseCollection>` |
| `valueNoticeSeen` | `Maybe<Scalars['Boolean']['output']>` |
| `videoval` | `Maybe<Scalars['Boolean']['output']>` |
| `votes` | `Maybe<VoteRelationResponseCollection>` |
| `wants` | `Maybe<WantRelationResponseCollection>` |
| `welcom_tops` | `Maybe<WelcomTopRelationResponseCollection>` |
| `work_ways` | `Maybe<WorkWayRelationResponseCollection>` |
| `worldwideAt` | `Maybe<Scalars['DateTime']['output']>` |
| `worldwideLang` | `Maybe<Scalars['String']['output']>` |
| `worldwideVersion` | `Maybe<Scalars['String']['output']>` |
| `zohars` | `Maybe<ZoharRelationResponseCollection>` |

### Vallue
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `decisions` | `Maybe<DecisionRelationResponseCollection>` |
| `decisionsles` | `Maybe<DecisionRelationResponseCollection>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<VallueRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `ratsons` | `Maybe<RatsonRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `valueName` | `Scalars['String']['output']` |

### Vote
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `deas` | `Maybe<DeaRelationResponseCollection>` |
| `decision` | `Maybe<DecisionEntityResponse>` |
| `hazbaah` | `Maybe<HazbaahEntityResponse>` |
| `item_idx` | `Maybe<Scalars['Int']['output']>` |
| `item_kind` | `Maybe<Enum_Vote_Item_Kind>` |
| `matanotpend` | `Maybe<MatanotpendEntityResponse>` |
| `nego` | `Maybe<NegoEntityResponse>` |
| `ok` | `Maybe<Scalars['Boolean']['output']>` |
| `order` | `Maybe<Scalars['Int']['output']>` |
| `ratson` | `Maybe<RatsonEntityResponse>` |
| `ratson_proposal` | `Maybe<RatsonProposalEntityResponse>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `sheirutpend` | `Maybe<SheirutpendEntityResponse>` |
| `timer` | `Maybe<TimerEntityResponse>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `what` | `Maybe<Scalars['Boolean']['output']>` |
| `why` | `Maybe<Scalars['String']['output']>` |

### Want
| Field | Type |
|-------|------|
| `amountalready` | `Maybe<Scalars['Float']['output']>` |
| `appruved` | `Maybe<Scalars['Boolean']['output']>` |
| `archived` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `finnish` | `Maybe<Scalars['DateTime']['output']>` |
| `halukas` | `Maybe<HalukaRelationResponseCollection>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<WantRelationResponseCollection>` |
| `monters` | `Maybe<MonterRelationResponseCollection>` |
| `sheirut` | `Maybe<SheirutEntityResponse>` |
| `starte` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### WelcomTop
| Field | Type |
|-------|------|
| `clicked` | `Scalars['Boolean']['output']` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### Whatandwhy
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<WhatandwhyRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `what` | `Scalars['Boolean']['output']` |
| `why` | `Scalars['String']['output']` |

### WorkWay
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `locale` | `Maybe<Scalars['String']['output']>` |
| `localizations` | `Maybe<WorkWayRelationResponseCollection>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `negopendmissions` | `Maybe<NegopendmissionRelationResponseCollection>` |
| `open_missions` | `Maybe<OpenMissionRelationResponseCollection>` |
| `pendms` | `Maybe<PendmRelationResponseCollection>` |
| `projects` | `Maybe<ProjectRelationResponseCollection>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users` | `Maybe<UsersPermissionsUserRelationResponseCollection>` |
| `workWayName` | `Scalars['String']['output']` |

### Yat
| Field | Type |
|-------|------|
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `modes` | `Maybe<ModeRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `sps` | `Maybe<SpRelationResponseCollection>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |

### Zohar
| Field | Type |
|-------|------|
| `allSubmited` | `Maybe<Scalars['Boolean']['output']>` |
| `createdAt` | `Maybe<Scalars['DateTime']['output']>` |
| `done` | `Maybe<Scalars['Boolean']['output']>` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |
| `project` | `Maybe<ProjectEntityResponse>` |
| `publishedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `updatedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `weekSt` | `Maybe<Scalars['Date']['output']>` |

---

## 🧩 Component Types (119)

These are Strapi components (reusable field groups).

### ComponentDesisionEditPend
| Field | Type |
|-------|------|
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `hearotMeyuchadot` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `skills` | `Maybe<SkillEntityResponse>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `tafkidims` | `Maybe<TafkidimEntityResponse>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `work_ways` | `Maybe<WorkWayEntityResponse>` |

### ComponentDesisionNegoarch
| Field | Type |
|-------|------|
| `bom` | `Maybe<Scalars['JSON']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `effectiveFrom` | `Maybe<Scalars['DateTime']['output']>` |
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `hoursOutcome` | `Maybe<Enum_Componentdesisionnegoarch_Hoursoutcome>` |
| `hoursToCredit` | `Maybe<Scalars['Float']['output']>` |
| `howMany` | `Maybe<Scalars['Int']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `kindOf` | `Maybe<Enum_Componentdesisionnegoarch_Kindof>` |
| `mode` | `Maybe<Enum_Componentdesisionnegoarch_Mode>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `ordern` | `Maybe<Scalars['Int']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `proposedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `shiftPattern` | `Maybe<Scalars['JSON']['output']>` |
| `shiftsMax` | `Maybe<Scalars['Int']['output']>` |
| `shiftsMin` | `Maybe<Scalars['Int']['output']>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualedf` | `Maybe<Scalars['DateTime']['output']>` |
| `transferTo` | `Maybe<MesimabetahalichEntityResponse>` |
| `variants` | `Maybe<Scalars['JSON']['output']>` |
| `why` | `Maybe<Scalars['String']['output']>` |
| `zman` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentDesisionNegoarchFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegoarchFiltersInput>>>` |
| `bom` | `InputMaybe<JsonFilterInput>` |
| `descrip` | `InputMaybe<StringFilterInput>` |
| `effectiveFrom` | `InputMaybe<DateTimeFilterInput>` |
| `hm` | `InputMaybe<FloatFilterInput>` |
| `hoursOutcome` | `InputMaybe<StringFilterInput>` |
| `hoursToCredit` | `InputMaybe<FloatFilterInput>` |
| `howMany` | `InputMaybe<IntFilterInput>` |
| `kindOf` | `InputMaybe<StringFilterInput>` |
| `mode` | `InputMaybe<StringFilterInput>` |
| `name` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentDesisionNegoarchFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegoarchFiltersInput>>>` |
| `ordern` | `InputMaybe<IntFilterInput>` |
| `price` | `InputMaybe<FloatFilterInput>` |
| `proposedBy` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `shiftPattern` | `InputMaybe<JsonFilterInput>` |
| `shiftsMax` | `InputMaybe<IntFilterInput>` |
| `shiftsMin` | `InputMaybe<IntFilterInput>` |
| `sqadualed` | `InputMaybe<DateTimeFilterInput>` |
| `sqadualedf` | `InputMaybe<DateTimeFilterInput>` |
| `transferTo` | `InputMaybe<MesimabetahalichFiltersInput>` |
| `variants` | `InputMaybe<JsonFilterInput>` |
| `why` | `InputMaybe<StringFilterInput>` |
| `zman` | `InputMaybe<DateTimeFilterInput>` |

### ComponentDesisionNegoarchInput
| Field | Type |
|-------|------|
| `bom` | `InputMaybe<Scalars['JSON']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `effectiveFrom` | `InputMaybe<Scalars['DateTime']['input']>` |
| `hm` | `InputMaybe<Scalars['Float']['input']>` |
| `hoursOutcome` | `InputMaybe<Enum_Componentdesisionnegoarch_Hoursoutcome>` |
| `hoursToCredit` | `InputMaybe<Scalars['Float']['input']>` |
| `howMany` | `InputMaybe<Scalars['Int']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `kindOf` | `InputMaybe<Enum_Componentdesisionnegoarch_Kindof>` |
| `mode` | `InputMaybe<Enum_Componentdesisionnegoarch_Mode>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `ordern` | `InputMaybe<Scalars['Int']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `proposedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `shiftPattern` | `InputMaybe<Scalars['JSON']['input']>` |
| `shiftsMax` | `InputMaybe<Scalars['Int']['input']>` |
| `shiftsMin` | `InputMaybe<Scalars['Int']['input']>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sqadualedf` | `InputMaybe<Scalars['DateTime']['input']>` |
| `transferTo` | `InputMaybe<Scalars['ID']['input']>` |
| `variants` | `InputMaybe<Scalars['JSON']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |
| `zman` | `InputMaybe<Scalars['DateTime']['input']>` |

### ComponentDesisionNegodes
| Field | Type |
|-------|------|
| `des` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `pic` | `Maybe<UploadFileEntityResponse>` |
| `richdes` | `Maybe<Scalars['String']['output']>` |
| `text` | `Maybe<Scalars['String']['output']>` |

### ComponentDesisionNegom
| Field | Type |
|-------|------|
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `easy` | `Maybe<Scalars['Float']['output']>` |
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `kindOf` | `Maybe<Enum_Componentdesisionnegom_Kindof>` |
| `linkto` | `Maybe<Scalars['String']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `spnot` | `Maybe<Scalars['String']['output']>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualedf` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentDesisionNegopromo
| Field | Type |
|-------|------|
| `capOrders` | `Maybe<Scalars['Int']['output']>` |
| `capUnits` | `Maybe<Scalars['Int']['output']>` |
| `endsAt` | `Maybe<Scalars['DateTime']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `kind` | `Maybe<Enum_Componentdesisionnegopromo_Kind>` |
| `mode` | `Maybe<Enum_Componentdesisionnegopromo_Mode>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `ordern` | `Maybe<Scalars['Int']['output']>` |
| `perOrderMax` | `Maybe<Scalars['Int']['output']>` |
| `proposedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `rule` | `Maybe<Scalars['JSON']['output']>` |
| `scope` | `Maybe<Scalars['JSON']['output']>` |
| `startsAt` | `Maybe<Scalars['DateTime']['output']>` |
| `why` | `Maybe<Scalars['String']['output']>` |
| `zman` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentDesisionNegopromoFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegopromoFiltersInput>>>` |
| `capOrders` | `InputMaybe<IntFilterInput>` |
| `capUnits` | `InputMaybe<IntFilterInput>` |
| `endsAt` | `InputMaybe<DateTimeFilterInput>` |
| `kind` | `InputMaybe<StringFilterInput>` |
| `mode` | `InputMaybe<StringFilterInput>` |
| `name` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentDesisionNegopromoFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegopromoFiltersInput>>>` |
| `ordern` | `InputMaybe<IntFilterInput>` |
| `perOrderMax` | `InputMaybe<IntFilterInput>` |
| `proposedBy` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `rule` | `InputMaybe<JsonFilterInput>` |
| `scope` | `InputMaybe<JsonFilterInput>` |
| `startsAt` | `InputMaybe<DateTimeFilterInput>` |
| `why` | `InputMaybe<StringFilterInput>` |
| `zman` | `InputMaybe<DateTimeFilterInput>` |

### ComponentDesisionNegopromoInput
| Field | Type |
|-------|------|
| `capOrders` | `InputMaybe<Scalars['Int']['input']>` |
| `capUnits` | `InputMaybe<Scalars['Int']['input']>` |
| `endsAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `kind` | `InputMaybe<Enum_Componentdesisionnegopromo_Kind>` |
| `mode` | `InputMaybe<Enum_Componentdesisionnegopromo_Mode>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `ordern` | `InputMaybe<Scalars['Int']['input']>` |
| `perOrderMax` | `InputMaybe<Scalars['Int']['input']>` |
| `proposedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `rule` | `InputMaybe<Scalars['JSON']['input']>` |
| `scope` | `InputMaybe<Scalars['JSON']['input']>` |
| `startsAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |
| `zman` | `InputMaybe<Scalars['DateTime']['input']>` |

### ComponentDesisionNegostipend
| Field | Type |
|-------|------|
| `costShare` | `Maybe<Scalars['Float']['output']>` |
| `cycleSize` | `Maybe<Scalars['Int']['output']>` |
| `end` | `Maybe<Scalars['DateTime']['output']>` |
| `equityMultiplier` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `mode` | `Maybe<Enum_Componentdesisionnegostipend_Mode>` |
| `monthlyCap` | `Maybe<Scalars['Float']['output']>` |
| `noticeCycles` | `Maybe<Scalars['Int']['output']>` |
| `ordern` | `Maybe<Scalars['Int']['output']>` |
| `proposedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `recourse` | `Maybe<Enum_Componentdesisionnegostipend_Recourse>` |
| `revenueTrigger` | `Maybe<Scalars['Float']['output']>` |
| `scope` | `Maybe<Enum_Componentdesisionnegostipend_Scope>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `stipendRate` | `Maybe<Scalars['Float']['output']>` |
| `totalCap` | `Maybe<Scalars['Float']['output']>` |
| `why` | `Maybe<Scalars['String']['output']>` |
| `zman` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentDesisionNegostipendFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegostipendFiltersInput>>>` |
| `costShare` | `InputMaybe<FloatFilterInput>` |
| `cycleSize` | `InputMaybe<IntFilterInput>` |
| `end` | `InputMaybe<DateTimeFilterInput>` |
| `equityMultiplier` | `InputMaybe<FloatFilterInput>` |
| `mode` | `InputMaybe<StringFilterInput>` |
| `monthlyCap` | `InputMaybe<FloatFilterInput>` |
| `not` | `InputMaybe<ComponentDesisionNegostipendFiltersInput>` |
| `noticeCycles` | `InputMaybe<IntFilterInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegostipendFiltersInput>>>` |
| `ordern` | `InputMaybe<IntFilterInput>` |
| `proposedBy` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `recourse` | `InputMaybe<StringFilterInput>` |
| `revenueTrigger` | `InputMaybe<FloatFilterInput>` |
| `scope` | `InputMaybe<StringFilterInput>` |
| `start` | `InputMaybe<DateTimeFilterInput>` |
| `stipendRate` | `InputMaybe<FloatFilterInput>` |
| `totalCap` | `InputMaybe<FloatFilterInput>` |
| `why` | `InputMaybe<StringFilterInput>` |
| `zman` | `InputMaybe<DateTimeFilterInput>` |

### ComponentDesisionNegostipendInput
| Field | Type |
|-------|------|
| `costShare` | `InputMaybe<Scalars['Float']['input']>` |
| `cycleSize` | `InputMaybe<Scalars['Int']['input']>` |
| `end` | `InputMaybe<Scalars['DateTime']['input']>` |
| `equityMultiplier` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `mode` | `InputMaybe<Enum_Componentdesisionnegostipend_Mode>` |
| `monthlyCap` | `InputMaybe<Scalars['Float']['input']>` |
| `noticeCycles` | `InputMaybe<Scalars['Int']['input']>` |
| `ordern` | `InputMaybe<Scalars['Int']['input']>` |
| `proposedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `recourse` | `InputMaybe<Enum_Componentdesisionnegostipend_Recourse>` |
| `revenueTrigger` | `InputMaybe<Scalars['Float']['input']>` |
| `scope` | `InputMaybe<Enum_Componentdesisionnegostipend_Scope>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stipendRate` | `InputMaybe<Scalars['Float']['input']>` |
| `totalCap` | `InputMaybe<Scalars['Float']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |
| `zman` | `InputMaybe<Scalars['DateTime']['input']>` |

### ComponentEventsAgendaItem
| Field | Type |
|-------|------|
| `desc` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `minutes` | `Maybe<Scalars['Int']['output']>` |
| `title` | `Scalars['String']['output']` |

### ComponentEventsAgendaItemFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentEventsAgendaItemFiltersInput>>>` |
| `desc` | `InputMaybe<StringFilterInput>` |
| `minutes` | `InputMaybe<IntFilterInput>` |
| `not` | `InputMaybe<ComponentEventsAgendaItemFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentEventsAgendaItemFiltersInput>>>` |
| `title` | `InputMaybe<StringFilterInput>` |

### ComponentEventsAgendaItemInput
| Field | Type |
|-------|------|
| `desc` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `minutes` | `InputMaybe<Scalars['Int']['input']>` |
| `title` | `InputMaybe<Scalars['String']['input']>` |

### ComponentEventsFaqItem
| Field | Type |
|-------|------|
| `a` | `Scalars['String']['output']` |
| `id` | `Scalars['ID']['output']` |
| `q` | `Scalars['String']['output']` |

### ComponentEventsFaqItemFiltersInput
| Field | Type |
|-------|------|
| `a` | `InputMaybe<StringFilterInput>` |
| `and` | `InputMaybe<Array<InputMaybe<ComponentEventsFaqItemFiltersInput>>>` |
| `not` | `InputMaybe<ComponentEventsFaqItemFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentEventsFaqItemFiltersInput>>>` |
| `q` | `InputMaybe<StringFilterInput>` |

### ComponentEventsFaqItemInput
| Field | Type |
|-------|------|
| `a` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `q` | `InputMaybe<Scalars['String']['input']>` |

### ComponentEventsSession
| Field | Type |
|-------|------|
| `capacity` | `Maybe<Scalars['Int']['output']>` |
| `durationMin` | `Maybe<Scalars['Int']['output']>` |
| `externalUrl` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `key` | `Scalars['String']['output']` |
| `pgisha` | `Maybe<PgishaEntityResponse>` |
| `recordingUrl` | `Maybe<Scalars['String']['output']>` |
| `room` | `Maybe<Enum_Componenteventssession_Room>` |
| `startsAt` | `Scalars['DateTime']['output']` |
| `state` | `Maybe<Enum_Componenteventssession_State>` |
| `timezone` | `Maybe<Scalars['String']['output']>` |

### ComponentEventsSessionFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentEventsSessionFiltersInput>>>` |
| `capacity` | `InputMaybe<IntFilterInput>` |
| `durationMin` | `InputMaybe<IntFilterInput>` |
| `externalUrl` | `InputMaybe<StringFilterInput>` |
| `key` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentEventsSessionFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentEventsSessionFiltersInput>>>` |
| `pgisha` | `InputMaybe<PgishaFiltersInput>` |
| `recordingUrl` | `InputMaybe<StringFilterInput>` |
| `room` | `InputMaybe<StringFilterInput>` |
| `startsAt` | `InputMaybe<DateTimeFilterInput>` |
| `state` | `InputMaybe<StringFilterInput>` |
| `timezone` | `InputMaybe<StringFilterInput>` |

### ComponentEventsSessionInput
| Field | Type |
|-------|------|
| `capacity` | `InputMaybe<Scalars['Int']['input']>` |
| `durationMin` | `InputMaybe<Scalars['Int']['input']>` |
| `externalUrl` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `pgisha` | `InputMaybe<Scalars['ID']['input']>` |
| `recordingUrl` | `InputMaybe<Scalars['String']['input']>` |
| `room` | `InputMaybe<Enum_Componenteventssession_Room>` |
| `startsAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `state` | `InputMaybe<Enum_Componenteventssession_State>` |
| `timezone` | `InputMaybe<Scalars['String']['input']>` |

### ComponentNewCoveredMissions
| Field | Type |
|-------|------|
| `extracted_mission_idx` | `Maybe<Scalars['String']['output']>` |
| `hours` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `price` | `Maybe<Scalars['Float']['output']>` |

### ComponentNewCoveredMissionsFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewCoveredMissionsFiltersInput>>>` |
| `extracted_mission_idx` | `InputMaybe<StringFilterInput>` |
| `hours` | `InputMaybe<FloatFilterInput>` |
| `not` | `InputMaybe<ComponentNewCoveredMissionsFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewCoveredMissionsFiltersInput>>>` |
| `price` | `InputMaybe<FloatFilterInput>` |

### ComponentNewCoveredMissionsInput
| Field | Type |
|-------|------|
| `extracted_mission_idx` | `InputMaybe<Scalars['String']['input']>` |
| `hours` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |

### ComponentNewCoveredResources
| Field | Type |
|-------|------|
| `extracted_resource_idx` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `quantity` | `Maybe<Scalars['Float']['output']>` |

### ComponentNewCoveredResourcesFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewCoveredResourcesFiltersInput>>>` |
| `extracted_resource_idx` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentNewCoveredResourcesFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewCoveredResourcesFiltersInput>>>` |
| `price` | `InputMaybe<FloatFilterInput>` |
| `quantity` | `InputMaybe<FloatFilterInput>` |

### ComponentNewCoveredResourcesInput
| Field | Type |
|-------|------|
| `extracted_resource_idx` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `quantity` | `InputMaybe<Scalars['Float']['input']>` |

### ComponentNewEdits
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `versionText` | `Maybe<Scalars['String']['output']>` |

### ComponentNewEditsFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewEditsFiltersInput>>>` |
| `not` | `InputMaybe<ComponentNewEditsFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewEditsFiltersInput>>>` |
| `versionText` | `InputMaybe<StringFilterInput>` |

### ComponentNewEditsInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `versionText` | `InputMaybe<Scalars['String']['input']>` |

### ComponentNewExtractedMissions
| Field | Type |
|-------|------|
| `hoursEst` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `importance` | `Maybe<Enum_Componentnewextractedmissions_Importance>` |
| `missions` | `Maybe<MissionRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `notes` | `Maybe<Scalars['String']['output']>` |

### ComponentNewExtractedMissionsMissionsArgs
| Field | Type |
|-------|------|
| `filters` | `InputMaybe<MissionFiltersInput>` |
| `pagination` | `InputMaybe<PaginationArg>` |
| `publicationState` | `InputMaybe<PublicationState>` |
| `sort` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |

### ComponentNewExtractedMissionsFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewExtractedMissionsFiltersInput>>>` |
| `hoursEst` | `InputMaybe<FloatFilterInput>` |
| `importance` | `InputMaybe<StringFilterInput>` |
| `missions` | `InputMaybe<MissionFiltersInput>` |
| `name` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentNewExtractedMissionsFiltersInput>` |
| `notes` | `InputMaybe<StringFilterInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewExtractedMissionsFiltersInput>>>` |

### ComponentNewExtractedMissionsInput
| Field | Type |
|-------|------|
| `hoursEst` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `importance` | `InputMaybe<Enum_Componentnewextractedmissions_Importance>` |
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |

### ComponentNewExtractedResources
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `importance` | `Maybe<Enum_Componentnewextractedresources_Importance>` |
| `kindOf` | `Maybe<Enum_Componentnewextractedresources_Kindof>` |
| `mashaabims` | `Maybe<MashaabimRelationResponseCollection>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `quantityEst` | `Maybe<Scalars['Float']['output']>` |

### ComponentNewExtractedResourcesMashaabimsArgs
| Field | Type |
|-------|------|
| `filters` | `InputMaybe<MashaabimFiltersInput>` |
| `pagination` | `InputMaybe<PaginationArg>` |
| `publicationState` | `InputMaybe<PublicationState>` |
| `sort` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |

### ComponentNewExtractedResourcesFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewExtractedResourcesFiltersInput>>>` |
| `importance` | `InputMaybe<StringFilterInput>` |
| `kindOf` | `InputMaybe<StringFilterInput>` |
| `mashaabims` | `InputMaybe<MashaabimFiltersInput>` |
| `name` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentNewExtractedResourcesFiltersInput>` |
| `notes` | `InputMaybe<StringFilterInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewExtractedResourcesFiltersInput>>>` |
| `quantityEst` | `InputMaybe<FloatFilterInput>` |

### ComponentNewExtractedResourcesInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `importance` | `InputMaybe<Enum_Componentnewextractedresources_Importance>` |
| `kindOf` | `InputMaybe<Enum_Componentnewextractedresources_Kindof>` |
| `mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `quantityEst` | `InputMaybe<Scalars['Float']['input']>` |

### ComponentNewLocation
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `lat` | `Maybe<Scalars['Float']['output']>` |
| `lng` | `Maybe<Scalars['Float']['output']>` |
| `location_hint` | `Maybe<Scalars['String']['output']>` |
| `location_mode` | `Maybe<Enum_Componentnewlocation_Location_Mode>` |
| `radius` | `Maybe<Scalars['Long']['output']>` |

### ComponentNewLocationFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewLocationFiltersInput>>>` |
| `lat` | `InputMaybe<FloatFilterInput>` |
| `lng` | `InputMaybe<FloatFilterInput>` |
| `location_hint` | `InputMaybe<StringFilterInput>` |
| `location_mode` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentNewLocationFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewLocationFiltersInput>>>` |
| `radius` | `InputMaybe<LongFilterInput>` |

### ComponentNewLocationInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `lat` | `InputMaybe<Scalars['Float']['input']>` |
| `lng` | `InputMaybe<Scalars['Float']['input']>` |
| `location_hint` | `InputMaybe<Scalars['String']['input']>` |
| `location_mode` | `InputMaybe<Enum_Componentnewlocation_Location_Mode>` |
| `radius` | `InputMaybe<Scalars['Long']['input']>` |

### ComponentNewMeeting
| Field | Type |
|-------|------|
| `available` | `Maybe<Scalars['Boolean']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ComponentNewMeetingFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewMeetingFiltersInput>>>` |
| `available` | `InputMaybe<BooleanFilterInput>` |
| `not` | `InputMaybe<ComponentNewMeetingFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewMeetingFiltersInput>>>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |

### ComponentNewMeetingInput
| Field | Type |
|-------|------|
| `available` | `InputMaybe<Scalars['Boolean']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentNewMonter
| Field | Type |
|-------|------|
| `finnished_mission` | `Maybe<FinnishedMissionEntityResponse>` |
| `hours` | `Maybe<Scalars['Float']['output']>` |
| `hoursDone` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `isDone` | `Maybe<Scalars['Boolean']['output']>` |
| `monthStart` | `Maybe<Scalars['Date']['output']>` |

### ComponentNewMonterFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewMonterFiltersInput>>>` |
| `finnished_mission` | `InputMaybe<FinnishedMissionFiltersInput>` |
| `hours` | `InputMaybe<FloatFilterInput>` |
| `hoursDone` | `InputMaybe<FloatFilterInput>` |
| `isDone` | `InputMaybe<BooleanFilterInput>` |
| `monthStart` | `InputMaybe<DateFilterInput>` |
| `not` | `InputMaybe<ComponentNewMonterFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewMonterFiltersInput>>>` |

### ComponentNewMonterInput
| Field | Type |
|-------|------|
| `finnished_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `hours` | `InputMaybe<Scalars['Float']['input']>` |
| `hoursDone` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `isDone` | `InputMaybe<Scalars['Boolean']['input']>` |
| `monthStart` | `InputMaybe<Scalars['Date']['input']>` |

### ComponentNewNego
| Field | Type |
|-------|------|
| `dates` | `Maybe<Scalars['DateTime']['output']>` |
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `hearotMeyuchadot` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `ide` | `Maybe<Scalars['Int']['output']>` |
| `isOriginal` | `Maybe<Scalars['Boolean']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `noofhours` | `Maybe<Scalars['Float']['output']>` |
| `perhour` | `Maybe<Scalars['Float']['output']>` |
| `skills` | `Maybe<SkillRelationResponseCollection>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `tafkidim` | `Maybe<TafkidimEntityResponse>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `work_way` | `Maybe<WorkWayEntityResponse>` |

### ComponentNewNegoSkillsArgs
| Field | Type |
|-------|------|
| `filters` | `InputMaybe<SkillFiltersInput>` |
| `pagination` | `InputMaybe<PaginationArg>` |
| `publicationState` | `InputMaybe<PublicationState>` |
| `sort` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |

### ComponentNewNegoFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewNegoFiltersInput>>>` |
| `dates` | `InputMaybe<DateTimeFilterInput>` |
| `descrip` | `InputMaybe<StringFilterInput>` |
| `hearotMeyuchadot` | `InputMaybe<StringFilterInput>` |
| `ide` | `InputMaybe<IntFilterInput>` |
| `isOriginal` | `InputMaybe<BooleanFilterInput>` |
| `name` | `InputMaybe<StringFilterInput>` |
| `noofhours` | `InputMaybe<FloatFilterInput>` |
| `not` | `InputMaybe<ComponentNewNegoFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewNegoFiltersInput>>>` |
| `perhour` | `InputMaybe<FloatFilterInput>` |
| `skills` | `InputMaybe<SkillFiltersInput>` |
| `sqadualed` | `InputMaybe<DateTimeFilterInput>` |
| `tafkidim` | `InputMaybe<TafkidimFiltersInput>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `work_way` | `InputMaybe<WorkWayFiltersInput>` |

### ComponentNewNegoInput
| Field | Type |
|-------|------|
| `dates` | `InputMaybe<Scalars['DateTime']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `hearotMeyuchadot` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `ide` | `InputMaybe<Scalars['Int']['input']>` |
| `isOriginal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `noofhours` | `InputMaybe<Scalars['Float']['input']>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `skills` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `tafkidim` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `work_way` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentNewNegom
| Field | Type |
|-------|------|
| `descrip` | `Maybe<Scalars['String']['output']>` |
| `easy` | `Maybe<Scalars['Float']['output']>` |
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `kindOf` | `Maybe<Enum_Componentnewnegom_Kindof>` |
| `linkto` | `Maybe<Scalars['String']['output']>` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `spnot` | `Maybe<Scalars['String']['output']>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualedf` | `Maybe<Scalars['DateTime']['output']>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### ComponentNewNegomVotsArgs
| Field | Type |
|-------|------|
| `filters` | `InputMaybe<ComponentProjectsVotsFiltersInput>` |
| `pagination` | `InputMaybe<PaginationArg>` |
| `sort` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |

### ComponentNewNegomFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewNegomFiltersInput>>>` |
| `descrip` | `InputMaybe<StringFilterInput>` |
| `easy` | `InputMaybe<FloatFilterInput>` |
| `hm` | `InputMaybe<FloatFilterInput>` |
| `kindOf` | `InputMaybe<StringFilterInput>` |
| `linkto` | `InputMaybe<StringFilterInput>` |
| `name` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentNewNegomFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewNegomFiltersInput>>>` |
| `price` | `InputMaybe<FloatFilterInput>` |
| `spnot` | `InputMaybe<StringFilterInput>` |
| `sqadualed` | `InputMaybe<DateTimeFilterInput>` |
| `sqadualedf` | `InputMaybe<DateTimeFilterInput>` |
| `vots` | `InputMaybe<ComponentProjectsVotsFiltersInput>` |

### ComponentNewNegomInput
| Field | Type |
|-------|------|
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `easy` | `InputMaybe<Scalars['Float']['input']>` |
| `hm` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `kindOf` | `InputMaybe<Enum_Componentnewnegom_Kindof>` |
| `linkto` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `spnot` | `InputMaybe<Scalars['String']['input']>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sqadualedf` | `InputMaybe<Scalars['DateTime']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### ComponentNewSeen
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `seenBy` | `Maybe<Scalars['Boolean']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ComponentNewSeenFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewSeenFiltersInput>>>` |
| `not` | `InputMaybe<ComponentNewSeenFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewSeenFiltersInput>>>` |
| `seenBy` | `InputMaybe<BooleanFilterInput>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |

### ComponentNewSeenInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `seenBy` | `InputMaybe<Scalars['Boolean']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentNewTimes
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `stop` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentNewTimesFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewTimesFiltersInput>>>` |
| `not` | `InputMaybe<ComponentNewTimesFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewTimesFiltersInput>>>` |
| `start` | `InputMaybe<DateTimeFilterInput>` |
| `stop` | `InputMaybe<DateTimeFilterInput>` |

### ComponentNewTimesInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stop` | `InputMaybe<Scalars['DateTime']['input']>` |

### ComponentNewUserAndIshur
| Field | Type |
|-------|------|
| `appruved` | `Maybe<Scalars['Boolean']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ComponentNewUserAndIshurFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewUserAndIshurFiltersInput>>>` |
| `appruved` | `InputMaybe<BooleanFilterInput>` |
| `not` | `InputMaybe<ComponentNewUserAndIshurFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewUserAndIshurFiltersInput>>>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |

### ComponentNewUserAndIshurInput
| Field | Type |
|-------|------|
| `appruved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentNewWillingnessEntries
| Field | Type |
|-------|------|
| `agree` | `Maybe<Scalars['Boolean']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `item_idx` | `Maybe<Scalars['Int']['output']>` |
| `item_kind` | `Maybe<Enum_Componentnewwillingnessentries_Item_Kind>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `submittedAt` | `Maybe<Scalars['DateTime']['output']>` |
| `termsDigest` | `Maybe<Scalars['String']['output']>` |
| `user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `willingAmount` | `Maybe<Scalars['Float']['output']>` |
| `willingHours` | `Maybe<Scalars['Float']['output']>` |

### ComponentNewWillingnessEntriesFiltersInput
| Field | Type |
|-------|------|
| `agree` | `InputMaybe<BooleanFilterInput>` |
| `and` | `InputMaybe<Array<InputMaybe<ComponentNewWillingnessEntriesFiltersInput>>>` |
| `item_idx` | `InputMaybe<IntFilterInput>` |
| `item_kind` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentNewWillingnessEntriesFiltersInput>` |
| `note` | `InputMaybe<StringFilterInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentNewWillingnessEntriesFiltersInput>>>` |
| `submittedAt` | `InputMaybe<DateTimeFilterInput>` |
| `termsDigest` | `InputMaybe<StringFilterInput>` |
| `user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `willingAmount` | `InputMaybe<FloatFilterInput>` |
| `willingHours` | `InputMaybe<FloatFilterInput>` |

### ComponentNewWillingnessEntriesInput
| Field | Type |
|-------|------|
| `agree` | `InputMaybe<Scalars['Boolean']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `item_idx` | `InputMaybe<Scalars['Int']['input']>` |
| `item_kind` | `InputMaybe<Enum_Componentnewwillingnessentries_Item_Kind>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `submittedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `termsDigest` | `InputMaybe<Scalars['String']['input']>` |
| `user` | `InputMaybe<Scalars['ID']['input']>` |
| `willingAmount` | `InputMaybe<Scalars['Float']['input']>` |
| `willingHours` | `InputMaybe<Scalars['Float']['input']>` |

### ComponentProjectsAtCostEntry
| Field | Type |
|-------|------|
| `amount` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `receipt` | `Maybe<UploadFileEntityResponse>` |
| `recipeResource` | `Maybe<MatanotRecipeResourceEntityResponse>` |
| `reportedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `round` | `Maybe<Scalars['Int']['output']>` |
| `status` | `Maybe<Enum_Componentprojectsatcostentry_Status>` |

### ComponentProjectsAtCostEntryFiltersInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<FloatFilterInput>` |
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsAtCostEntryFiltersInput>>>` |
| `not` | `InputMaybe<ComponentProjectsAtCostEntryFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsAtCostEntryFiltersInput>>>` |
| `recipeResource` | `InputMaybe<MatanotRecipeResourceFiltersInput>` |
| `reportedBy` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `round` | `InputMaybe<IntFilterInput>` |
| `status` | `InputMaybe<StringFilterInput>` |

### ComponentProjectsAtCostEntryInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `receipt` | `InputMaybe<Scalars['ID']['input']>` |
| `recipeResource` | `InputMaybe<Scalars['ID']['input']>` |
| `reportedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `round` | `InputMaybe<Scalars['Int']['input']>` |
| `status` | `InputMaybe<Enum_Componentprojectsatcostentry_Status>` |

### ComponentProjectsChatre
| Field | Type |
|-------|------|
| `freetext` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `seen` | `Maybe<Scalars['Boolean']['output']>` |
| `send` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `when` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentProjectsChatreFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsChatreFiltersInput>>>` |
| `freetext` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsChatreFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsChatreFiltersInput>>>` |
| `seen` | `InputMaybe<BooleanFilterInput>` |
| `send` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `when` | `InputMaybe<DateTimeFilterInput>` |

### ComponentProjectsChatreInput
| Field | Type |
|-------|------|
| `freetext` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `seen` | `InputMaybe<Scalars['Boolean']['input']>` |
| `send` | `InputMaybe<Scalars['ID']['input']>` |
| `when` | `InputMaybe<Scalars['DateTime']['input']>` |

### ComponentProjectsConsumedMashabetahalichDeliveries
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `mashabetahalich` | `Maybe<MashabetahalichEntityResponse>` |
| `quantity` | `Maybe<Scalars['Float']['output']>` |

### ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMashabetahalichDeliverie...` |
| `maap` | `InputMaybe<MaapFiltersInput>` |
| `mashabetahalich` | `InputMaybe<MashabetahalichFiltersInput>` |
| `not` | `InputMaybe<ComponentProjectsConsumedMashabetahalichDeliveriesFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMashabetahalichDeliverie...` |
| `quantity` | `InputMaybe<FloatFilterInput>` |

### ComponentProjectsConsumedMashabetahalichDeliveriesInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `maap` | `InputMaybe<Scalars['ID']['input']>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `quantity` | `InputMaybe<Scalars['Float']['input']>` |

### ComponentProjectsConsumedMissionHours
| Field | Type |
|-------|------|
| `hours` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `mesimabetahalich` | `Maybe<MesimabetahalichEntityResponse>` |

### ComponentProjectsConsumedMissionHoursFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>>>` |
| `hours` | `InputMaybe<FloatFilterInput>` |
| `mesimabetahalich` | `InputMaybe<MesimabetahalichFiltersInput>` |
| `not` | `InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMissionHoursFiltersInput>>>` |

### ComponentProjectsConsumedMissionHoursInput
| Field | Type |
|-------|------|
| `hours` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentProjectsConsumedOpenMu
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `open_mashaabim` | `Maybe<OpenMashaabimEntityResponse>` |
| `units` | `Maybe<Scalars['Float']['output']>` |

### ComponentProjectsConsumedOpenMuFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>>>` |
| `not` | `InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>` |
| `open_mashaabim` | `InputMaybe<OpenMashaabimFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedOpenMuFiltersInput>>>` |
| `units` | `InputMaybe<FloatFilterInput>` |

### ComponentProjectsConsumedOpenMuInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `units` | `InputMaybe<Scalars['Float']['input']>` |

### ComponentProjectsDeliveries
| Field | Type |
|-------|------|
| `confirmedBy` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `cycleIndex` | `Maybe<Scalars['Int']['output']>` |
| `deliveredAt` | `Maybe<Scalars['DateTime']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `maap` | `Maybe<MaapEntityResponse>` |
| `note` | `Maybe<Scalars['String']['output']>` |
| `quantity` | `Maybe<Scalars['Float']['output']>` |
| `sheirut_fulfillment` | `Maybe<SheirutFulfillmentEntityResponse>` |

### ComponentProjectsDeliveriesFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsDeliveriesFiltersInput>>>` |
| `confirmedBy` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `cycleIndex` | `InputMaybe<IntFilterInput>` |
| `deliveredAt` | `InputMaybe<DateTimeFilterInput>` |
| `maap` | `InputMaybe<MaapFiltersInput>` |
| `not` | `InputMaybe<ComponentProjectsDeliveriesFiltersInput>` |
| `note` | `InputMaybe<StringFilterInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsDeliveriesFiltersInput>>>` |
| `quantity` | `InputMaybe<FloatFilterInput>` |
| `sheirut_fulfillment` | `InputMaybe<SheirutFulfillmentFiltersInput>` |

### ComponentProjectsDeliveriesInput
| Field | Type |
|-------|------|
| `confirmedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `cycleIndex` | `InputMaybe<Scalars['Int']['input']>` |
| `deliveredAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `maap` | `InputMaybe<Scalars['ID']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `quantity` | `InputMaybe<Scalars['Float']['input']>` |
| `sheirut_fulfillment` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentProjectsHandoff
| Field | Type |
|-------|------|
| `at` | `Maybe<Scalars['DateTime']['output']>` |
| `by` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `changes` | `Maybe<Scalars['JSON']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `links` | `Maybe<Scalars['JSON']['output']>` |
| `messageId` | `Maybe<Scalars['String']['output']>` |
| `phase` | `Maybe<Enum_Componentprojectshandoff_Phase>` |
| `remaining` | `Maybe<Scalars['JSON']['output']>` |
| `summary` | `Maybe<Scalars['String']['output']>` |
| `verifySteps` | `Maybe<Scalars['JSON']['output']>` |
| `via` | `Maybe<Enum_Componentprojectshandoff_Via>` |

### ComponentProjectsHandoffFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsHandoffFiltersInput>>>` |
| `at` | `InputMaybe<DateTimeFilterInput>` |
| `by` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `changes` | `InputMaybe<JsonFilterInput>` |
| `links` | `InputMaybe<JsonFilterInput>` |
| `messageId` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsHandoffFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsHandoffFiltersInput>>>` |
| `phase` | `InputMaybe<StringFilterInput>` |
| `remaining` | `InputMaybe<JsonFilterInput>` |
| `summary` | `InputMaybe<StringFilterInput>` |
| `verifySteps` | `InputMaybe<JsonFilterInput>` |
| `via` | `InputMaybe<StringFilterInput>` |

### ComponentProjectsHandoffInput
| Field | Type |
|-------|------|
| `at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `by` | `InputMaybe<Scalars['ID']['input']>` |
| `changes` | `InputMaybe<Scalars['JSON']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `links` | `InputMaybe<Scalars['JSON']['input']>` |
| `messageId` | `InputMaybe<Scalars['String']['input']>` |
| `phase` | `InputMaybe<Enum_Componentprojectshandoff_Phase>` |
| `remaining` | `InputMaybe<Scalars['JSON']['input']>` |
| `summary` | `InputMaybe<Scalars['String']['input']>` |
| `verifySteps` | `InputMaybe<Scalars['JSON']['input']>` |
| `via` | `InputMaybe<Enum_Componentprojectshandoff_Via>` |

### ComponentProjectsHervachti
| Field | Type |
|-------|------|
| `amount` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `matbea` | `Maybe<MatbeaEntityResponse>` |
| `mekabel` | `Maybe<Scalars['Boolean']['output']>` |
| `nirsham` | `Maybe<Scalars['Boolean']['output']>` |
| `noten` | `Maybe<Scalars['Boolean']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ComponentProjectsHervachtiFiltersInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<FloatFilterInput>` |
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsHervachtiFiltersInput>>>` |
| `matbea` | `InputMaybe<MatbeaFiltersInput>` |
| `mekabel` | `InputMaybe<BooleanFilterInput>` |
| `nirsham` | `InputMaybe<BooleanFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsHervachtiFiltersInput>` |
| `noten` | `InputMaybe<BooleanFilterInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsHervachtiFiltersInput>>>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |

### ComponentProjectsHervachtiInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `mekabel` | `InputMaybe<Scalars['Boolean']['input']>` |
| `nirsham` | `InputMaybe<Scalars['Boolean']['input']>` |
| `noten` | `InputMaybe<Scalars['Boolean']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentProjectsIGotMoney
| Field | Type |
|-------|------|
| `iGotMoney` | `Maybe<Scalars['Boolean']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ComponentProjectsIGotMoneyFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsIGotMoneyFiltersInput>>>` |
| `iGotMoney` | `InputMaybe<BooleanFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsIGotMoneyFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsIGotMoneyFiltersInput>>>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |

### ComponentProjectsIGotMoneyInput
| Field | Type |
|-------|------|
| `iGotMoney` | `InputMaybe<Scalars['Boolean']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ComponentProjectsMeeting
| Field | Type |
|-------|------|
| `available` | `Maybe<Scalars['Boolean']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ComponentProjectsMonter
| Field | Type |
|-------|------|
| `finnished_mission` | `Maybe<FinnishedMissionEntityResponse>` |
| `hours` | `Maybe<Scalars['Float']['output']>` |
| `hoursdon` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `isDone` | `Maybe<Scalars['Boolean']['output']>` |
| `monthStart` | `Maybe<Scalars['Date']['output']>` |

### ComponentProjectsNegodes
| Field | Type |
|-------|------|
| `des` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `name` | `Maybe<Scalars['String']['output']>` |
| `newHours` | `Maybe<Scalars['Int']['output']>` |
| `pic` | `Maybe<UploadFileEntityResponse>` |
| `rechdes` | `Maybe<Scalars['String']['output']>` |
| `vots` | `Maybe<Array<Maybe<ComponentProjectsVots>>>` |

### ComponentProjectsNegodesVotsArgs
| Field | Type |
|-------|------|
| `filters` | `InputMaybe<ComponentProjectsVotsFiltersInput>` |
| `pagination` | `InputMaybe<PaginationArg>` |
| `sort` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |

### ComponentProjectsNegodesFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsNegodesFiltersInput>>>` |
| `des` | `InputMaybe<StringFilterInput>` |
| `name` | `InputMaybe<StringFilterInput>` |
| `newHours` | `InputMaybe<IntFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsNegodesFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsNegodesFiltersInput>>>` |
| `rechdes` | `InputMaybe<StringFilterInput>` |
| `vots` | `InputMaybe<ComponentProjectsVotsFiltersInput>` |

### ComponentProjectsNegodesInput
| Field | Type |
|-------|------|
| `des` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `newHours` | `InputMaybe<Scalars['Int']['input']>` |
| `pic` | `InputMaybe<Scalars['ID']['input']>` |
| `rechdes` | `InputMaybe<Scalars['String']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### ComponentProjectsNegom
| Field | Type |
|-------|------|
| `hm` | `Maybe<Scalars['Float']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `kindOf` | `Maybe<Enum_Componentprojectsnegom_Kindof>` |
| `notes` | `Maybe<Scalars['String']['output']>` |
| `price` | `Maybe<Scalars['Float']['output']>` |
| `sqadualed` | `Maybe<Scalars['DateTime']['output']>` |
| `sqadualedf` | `Maybe<Scalars['DateTime']['output']>` |
| `total` | `Maybe<Scalars['Float']['output']>` |

### ComponentProjectsNegomFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsNegomFiltersInput>>>` |
| `hm` | `InputMaybe<FloatFilterInput>` |
| `kindOf` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsNegomFiltersInput>` |
| `notes` | `InputMaybe<StringFilterInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsNegomFiltersInput>>>` |
| `price` | `InputMaybe<FloatFilterInput>` |
| `sqadualed` | `InputMaybe<DateTimeFilterInput>` |
| `sqadualedf` | `InputMaybe<DateTimeFilterInput>` |
| `total` | `InputMaybe<FloatFilterInput>` |

### ComponentProjectsNegomInput
| Field | Type |
|-------|------|
| `hm` | `InputMaybe<Scalars['Float']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `kindOf` | `InputMaybe<Enum_Componentprojectsnegom_Kindof>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sqadualedf` | `InputMaybe<Scalars['DateTime']['input']>` |
| `total` | `InputMaybe<Scalars['Float']['input']>` |

### ComponentProjectsPendmnego
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `ide` | `Maybe<Scalars['Int']['output']>` |
| `negopendmission` | `Maybe<NegopendmissionEntityResponse>` |
| `order` | `Maybe<Scalars['Int']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `what` | `Maybe<Scalars['Boolean']['output']>` |
| `why` | `Maybe<Scalars['String']['output']>` |
| `zman` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentProjectsPendmnegoFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsPendmnegoFiltersInput>>>` |
| `ide` | `InputMaybe<IntFilterInput>` |
| `negopendmission` | `InputMaybe<NegopendmissionFiltersInput>` |
| `not` | `InputMaybe<ComponentProjectsPendmnegoFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsPendmnegoFiltersInput>>>` |
| `order` | `InputMaybe<IntFilterInput>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `what` | `InputMaybe<BooleanFilterInput>` |
| `why` | `InputMaybe<StringFilterInput>` |
| `zman` | `InputMaybe<DateTimeFilterInput>` |

### ComponentProjectsPendmnegoInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `ide` | `InputMaybe<Scalars['Int']['input']>` |
| `negopendmission` | `InputMaybe<Scalars['ID']['input']>` |
| `order` | `InputMaybe<Scalars['Int']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `what` | `InputMaybe<Scalars['Boolean']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |
| `zman` | `InputMaybe<Scalars['DateTime']['input']>` |

### ComponentProjectsShift
| Field | Type |
|-------|------|
| `finnish` | `Maybe<Scalars['DateTime']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `noofp` | `Maybe<Scalars['Int']['output']>` |
| `sidur` | `Maybe<SidurEntityResponse>` |
| `start` | `Maybe<Scalars['DateTime']['output']>` |
| `taken` | `Maybe<Scalars['Boolean']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |

### ComponentProjectsTaskdis
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `myWhy` | `Maybe<Scalars['String']['output']>` |
| `valiWhy` | `Maybe<Scalars['String']['output']>` |

### ComponentProjectsTaskdisFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsTaskdisFiltersInput>>>` |
| `myWhy` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsTaskdisFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsTaskdisFiltersInput>>>` |
| `valiWhy` | `InputMaybe<StringFilterInput>` |

### ComponentProjectsTaskdisInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `myWhy` | `InputMaybe<Scalars['String']['input']>` |
| `valiWhy` | `InputMaybe<Scalars['String']['input']>` |

### ComponentProjectsUsersOf
| Field | Type |
|-------|------|
| `finnished_mission` | `Maybe<FinnishedMissionEntityResponse>` |
| `id` | `Scalars['ID']['output']` |
| `joined` | `Maybe<Scalars['Date']['output']>` |
| `mesimabetahaliche` | `Maybe<MesimabetahalichEntityResponse>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `why` | `Maybe<Scalars['String']['output']>` |

### ComponentProjectsUsersOfFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsUsersOfFiltersInput>>>` |
| `finnished_mission` | `InputMaybe<FinnishedMissionFiltersInput>` |
| `joined` | `InputMaybe<DateFilterInput>` |
| `mesimabetahaliche` | `InputMaybe<MesimabetahalichFiltersInput>` |
| `not` | `InputMaybe<ComponentProjectsUsersOfFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsUsersOfFiltersInput>>>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `why` | `InputMaybe<StringFilterInput>` |

### ComponentProjectsUsersOfInput
| Field | Type |
|-------|------|
| `finnished_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `joined` | `InputMaybe<Scalars['Date']['input']>` |
| `mesimabetahaliche` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |

### ComponentProjectsVots
| Field | Type |
|-------|------|
| `id` | `Scalars['ID']['output']` |
| `ide` | `Maybe<Scalars['Int']['output']>` |
| `order` | `Maybe<Scalars['Int']['output']>` |
| `users_permissions_user` | `Maybe<UsersPermissionsUserEntityResponse>` |
| `via_project` | `Maybe<ProjectEntityResponse>` |
| `what` | `Maybe<Scalars['Boolean']['output']>` |
| `why` | `Maybe<Scalars['String']['output']>` |
| `zman` | `Maybe<Scalars['DateTime']['output']>` |

### ComponentProjectsVotsFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsFiltersInput>>>` |
| `ide` | `InputMaybe<IntFilterInput>` |
| `not` | `InputMaybe<ComponentProjectsVotsFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsFiltersInput>>>` |
| `order` | `InputMaybe<IntFilterInput>` |
| `users_permissions_user` | `InputMaybe<UsersPermissionsUserFiltersInput>` |
| `via_project` | `InputMaybe<ProjectFiltersInput>` |
| `what` | `InputMaybe<BooleanFilterInput>` |
| `why` | `InputMaybe<StringFilterInput>` |
| `zman` | `InputMaybe<DateTimeFilterInput>` |

### ComponentProjectsVotsInput
| Field | Type |
|-------|------|
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `ide` | `InputMaybe<Scalars['Int']['input']>` |
| `order` | `InputMaybe<Scalars['Int']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `via_project` | `InputMaybe<Scalars['ID']['input']>` |
| `what` | `InputMaybe<Scalars['Boolean']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |
| `zman` | `InputMaybe<Scalars['DateTime']['input']>` |

### ComponentShopOptionValue
| Field | Type |
|-------|------|
| `hex` | `Maybe<Scalars['String']['output']>` |
| `id` | `Scalars['ID']['output']` |
| `image` | `Maybe<UploadFileEntityResponse>` |
| `label` | `Maybe<Scalars['String']['output']>` |
| `position` | `Maybe<Scalars['Int']['output']>` |
| `value` | `Scalars['String']['output']` |

### ComponentShopOptionValueFiltersInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<ComponentShopOptionValueFiltersInput>>>` |
| `hex` | `InputMaybe<StringFilterInput>` |
| `label` | `InputMaybe<StringFilterInput>` |
| `not` | `InputMaybe<ComponentShopOptionValueFiltersInput>` |
| `or` | `InputMaybe<Array<InputMaybe<ComponentShopOptionValueFiltersInput>>>` |
| `position` | `InputMaybe<IntFilterInput>` |
| `value` | `InputMaybe<StringFilterInput>` |

### ComponentShopOptionValueInput
| Field | Type |
|-------|------|
| `hex` | `InputMaybe<Scalars['String']['input']>` |
| `id` | `InputMaybe<Scalars['ID']['input']>` |
| `image` | `InputMaybe<Scalars['ID']['input']>` |
| `label` | `InputMaybe<Scalars['String']['input']>` |
| `position` | `InputMaybe<Scalars['Int']['input']>` |
| `value` | `InputMaybe<Scalars['String']['input']>` |

---

## 📝 Input Types (161)

Used for creating/updating content.

### ActInput
| Field | Type |
|-------|------|
| `dateF` | `InputMaybe<Scalars['DateTime']['input']>` |
| `dateS` | `InputMaybe<Scalars['DateTime']['input']>` |
| `des` | `InputMaybe<Scalars['String']['input']>` |
| `externalId` | `InputMaybe<Scalars['String']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `fulfillment_step` | `InputMaybe<Scalars['ID']['input']>` |
| `handoffs` | `InputMaybe<Array<InputMaybe<ComponentProjectsHandoffInput>>>` |
| `hashivut` | `InputMaybe<Enum_Act_Hashivut>` |
| `isAssigned` | `InputMaybe<Scalars['Boolean']['input']>` |
| `link` | `InputMaybe<Scalars['String']['input']>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `my` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `myIshur` | `InputMaybe<Scalars['Boolean']['input']>` |
| `naasa` | `InputMaybe<Scalars['Boolean']['input']>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `order` | `InputMaybe<Scalars['ID']['input']>` |
| `order_line` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendm` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `shem` | `InputMaybe<Scalars['String']['input']>` |
| `source` | `InputMaybe<Enum_Act_Source>` |
| `status` | `InputMaybe<Scalars['Int']['input']>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `taskdis` | `InputMaybe<Array<InputMaybe<ComponentProjectsTaskdisInput>>>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `timers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `userAndIshur` | `InputMaybe<Array<InputMaybe<ComponentNewUserAndIshurInput>>>` |
| `vali` | `InputMaybe<Scalars['ID']['input']>` |
| `valiIshur` | `InputMaybe<Scalars['Boolean']['input']>` |

### ActtInput
| Field | Type |
|-------|------|
| `link` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |

### AiKeyInput
| Field | Type |
|-------|------|
| `cipher` | `InputMaybe<Scalars['String']['input']>` |
| `last4` | `InputMaybe<Scalars['String']['input']>` |
| `provider` | `InputMaybe<Scalars['String']['input']>` |
| `testedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `userId` | `InputMaybe<Scalars['String']['input']>` |

### AmanaAnswerInput
| Field | Type |
|-------|------|
| `because` | `InputMaybe<Enum_Amanaanswer_Because>` |
| `hear` | `InputMaybe<Scalars['Boolean']['input']>` |
| `intention` | `InputMaybe<Scalars['ID']['input']>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `place` | `InputMaybe<Scalars['ID']['input']>` |
| `proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `say` | `InputMaybe<Scalars['Boolean']['input']>` |
| `saying` | `InputMaybe<Scalars['ID']['input']>` |
| `stop` | `InputMaybe<Scalars['String']['input']>` |
| `text` | `InputMaybe<Scalars['ID']['input']>` |
| `voter` | `InputMaybe<Scalars['String']['input']>` |

### AmanaIntentionInput
| Field | Type |
|-------|------|
| `clause` | `InputMaybe<Scalars['Int']['input']>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |

### AmanaProposalInput
| Field | Type |
|-------|------|
| `author` | `InputMaybe<Scalars['String']['input']>` |
| `base` | `InputMaybe<Scalars['ID']['input']>` |
| `candidateText` | `InputMaybe<Scalars['ID']['input']>` |
| `candidateVersion` | `InputMaybe<Scalars['ID']['input']>` |
| `decidedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `intention` | `InputMaybe<Scalars['ID']['input']>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `kind` | `InputMaybe<Enum_Amanaproposal_Kind>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `origin` | `InputMaybe<Enum_Amanaproposal_Origin>` |
| `part` | `InputMaybe<Scalars['String']['input']>` |
| `sameMeaning` | `InputMaybe<Scalars['Boolean']['input']>` |
| `source` | `InputMaybe<Scalars['String']['input']>` |
| `state` | `InputMaybe<Enum_Amanaproposal_State>` |
| `words` | `InputMaybe<Scalars['String']['input']>` |

### AmanaSayingInput
| Field | Type |
|-------|------|
| `about` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `disagrees` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `kind` | `InputMaybe<Enum_Amanasaying_Kind>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `original` | `InputMaybe<Scalars['ID']['input']>` |
| `source` | `InputMaybe<Scalars['String']['input']>` |
| `sourceCheckedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sourceUrl` | `InputMaybe<Scalars['String']['input']>` |
| `state` | `InputMaybe<Enum_Amanasaying_State>` |
| `words` | `InputMaybe<Scalars['String']['input']>` |

### AmanaSignatureInput
| Field | Type |
|-------|------|
| `endedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `endedBy` | `InputMaybe<Enum_Amanasignature_Endedby>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `saying` | `InputMaybe<Scalars['ID']['input']>` |
| `signedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `signedBy` | `InputMaybe<Scalars['String']['input']>` |
| `signer` | `InputMaybe<Scalars['ID']['input']>` |
| `text` | `InputMaybe<Scalars['ID']['input']>` |

### AmanaTextInput
| Field | Type |
|-------|------|
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `lockedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `parts` | `InputMaybe<Scalars['JSON']['input']>` |
| `source` | `InputMaybe<Enum_Amanatext_Source>` |
| `state` | `InputMaybe<Enum_Amanatext_State>` |
| `text` | `InputMaybe<Scalars['String']['input']>` |
| `version` | `InputMaybe<Scalars['ID']['input']>` |

### AmanaVersionInput
| Field | Type |
|-------|------|
| `clause` | `InputMaybe<Scalars['Int']['input']>` |
| `intentions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `lockedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `number` | `InputMaybe<Scalars['Int']['input']>` |
| `previous` | `InputMaybe<Scalars['ID']['input']>` |
| `state` | `InputMaybe<Enum_Amanaversion_State>` |

### ApiKeyInput
| Field | Type |
|-------|------|
| `allowed_origins` | `InputMaybe<Scalars['JSON']['input']>` |
| `callback_url` | `InputMaybe<Scalars['String']['input']>` |
| `env` | `InputMaybe<Enum_Apikey_Env>` |
| `expiresAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `key_hash` | `InputMaybe<Scalars['String']['input']>` |
| `key_prefix` | `InputMaybe<Scalars['String']['input']>` |
| `lastUsedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `quotaPerDay` | `InputMaybe<Scalars['Int']['input']>` |
| `revoked` | `InputMaybe<Scalars['Boolean']['input']>` |
| `scopes` | `InputMaybe<Scalars['JSON']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `webhook_events` | `InputMaybe<Scalars['JSON']['input']>` |

### ArgumentInput
| Field | Type |
|-------|------|
| `arguments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `authorEmail` | `InputMaybe<Scalars['String']['input']>` |
| `authorExternalId` | `InputMaybe<Scalars['String']['input']>` |
| `authorName` | `InputMaybe<Scalars['String']['input']>` |
| `authorType` | `InputMaybe<Enum_Argument_Authortype>` |
| `body` | `InputMaybe<Scalars['String']['input']>` |
| `negotiation` | `InputMaybe<Scalars['ID']['input']>` |
| `parent` | `InputMaybe<Scalars['ID']['input']>` |
| `position` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stance` | `InputMaybe<Enum_Argument_Stance>` |
| `voters` | `InputMaybe<Scalars['JSON']['input']>` |
| `votes` | `InputMaybe<Scalars['Int']['input']>` |

### AskInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `chat` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `lapsedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `shiftsMax` | `InputMaybe<Scalars['Int']['input']>` |
| `shiftsMin` | `InputMaybe<Scalars['Int']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### AskmInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `as_project` | `InputMaybe<Scalars['ID']['input']>` |
| `chat` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `isSelfProposal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `nego_mashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendingMainVote` | `InputMaybe<Scalars['Boolean']['input']>` |
| `pmash` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sp` | `InputMaybe<Scalars['ID']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### AskwantInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `chat` | `InputMaybe<Array<InputMaybe<ComponentProjectsChatreInput>>>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### AssistantSessionInput
| Field | Type |
|-------|------|
| `appliedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `chezin` | `InputMaybe<Scalars['ID']['input']>` |
| `claimEmail` | `InputMaybe<Scalars['String']['input']>` |
| `claimExpiresAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `kind` | `InputMaybe<Enum_Assistantsession_Kind>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `revisions` | `InputMaybe<Scalars['JSON']['input']>` |
| `shareExpiresAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `shareKey` | `InputMaybe<Scalars['String']['input']>` |
| `sourceText` | `InputMaybe<Scalars['String']['input']>` |
| `startedVia` | `InputMaybe<Enum_Assistantsession_Startedvia>` |
| `state` | `InputMaybe<Scalars['JSON']['input']>` |
| `status` | `InputMaybe<Enum_Assistantsession_Status>` |
| `user` | `InputMaybe<Scalars['ID']['input']>` |
| `version` | `InputMaybe<Scalars['Int']['input']>` |

### BakashaInput
| Field | Type |
|-------|------|
| `furfiled` | `InputMaybe<Scalars['Boolean']['input']>` |
| `mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |

### BooleanFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>` |
| `contains` | `InputMaybe<Scalars['Boolean']['input']>` |
| `containsi` | `InputMaybe<Scalars['Boolean']['input']>` |
| `endsWith` | `InputMaybe<Scalars['Boolean']['input']>` |
| `eq` | `InputMaybe<Scalars['Boolean']['input']>` |
| `eqi` | `InputMaybe<Scalars['Boolean']['input']>` |
| `gt` | `InputMaybe<Scalars['Boolean']['input']>` |
| `gte` | `InputMaybe<Scalars['Boolean']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>` |
| `lt` | `InputMaybe<Scalars['Boolean']['input']>` |
| `lte` | `InputMaybe<Scalars['Boolean']['input']>` |
| `ne` | `InputMaybe<Scalars['Boolean']['input']>` |
| `nei` | `InputMaybe<Scalars['Boolean']['input']>` |
| `not` | `InputMaybe<BooleanFilterInput>` |
| `notContains` | `InputMaybe<Scalars['Boolean']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['Boolean']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['Boolean']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['Boolean']['input']>` |

### CategoryInput
| Field | Type |
|-------|------|
| `active` | `InputMaybe<Scalars['Boolean']['input']>` |
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `image` | `InputMaybe<Scalars['ID']['input']>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `parent` | `InputMaybe<Scalars['ID']['input']>` |
| `position` | `InputMaybe<Scalars['Int']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratsons` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `slug` | `InputMaybe<Scalars['String']['input']>` |

### ChezinInput
| Field | Type |
|-------|------|
| `assistant_sessions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `countries` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `deffinitions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `fullAgreement` | `InputMaybe<Scalars['Boolean']['input']>` |
| `invitedBy` | `InputMaybe<Scalars['String']['input']>` |
| `myQuotes` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `noMail` | `InputMaybe<Scalars['Boolean']['input']>` |
| `noOpHours` | `InputMaybe<Scalars['Float']['input']>` |
| `phoneNumber` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `shekelsPerHoure` | `InputMaybe<Scalars['Float']['input']>` |
| `signupLang` | `InputMaybe<Scalars['String']['input']>` |
| `signupNudgeAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `source` | `InputMaybe<Scalars['String']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ClauseInput
| Field | Type |
|-------|------|
| `authorExternalId` | `InputMaybe<Scalars['String']['input']>` |
| `authorType` | `InputMaybe<Enum_Clause_Authortype>` |
| `body` | `InputMaybe<Scalars['String']['input']>` |
| `confirmedByAuthor` | `InputMaybe<Scalars['Boolean']['input']>` |
| `issue` | `InputMaybe<Scalars['ID']['input']>` |
| `negotiation` | `InputMaybe<Scalars['ID']['input']>` |
| `origin` | `InputMaybe<Enum_Clause_Origin>` |
| `position` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stanceValue` | `InputMaybe<Scalars['Float']['input']>` |

### ConsentEventInput
| Field | Type |
|-------|------|
| `action` | `InputMaybe<Scalars['String']['input']>` |
| `actor` | `InputMaybe<Scalars['String']['input']>` |
| `eventId` | `InputMaybe<Scalars['String']['input']>` |
| `payload` | `InputMaybe<Scalars['JSON']['input']>` |
| `stateRoot` | `InputMaybe<Scalars['String']['input']>` |
| `subjectId` | `InputMaybe<Scalars['String']['input']>` |
| `subjectType` | `InputMaybe<Scalars['String']['input']>` |
| `ts` | `InputMaybe<Scalars['Long']['input']>` |

### ContentReportInput
| Field | Type |
|-------|------|
| `answerUntil` | `InputMaybe<Scalars['DateTime']['input']>` |
| `authors` | `InputMaybe<Scalars['JSON']['input']>` |
| `caseId` | `InputMaybe<Scalars['String']['input']>` |
| `copy` | `InputMaybe<Scalars['JSON']['input']>` |
| `held` | `InputMaybe<Scalars['Boolean']['input']>` |
| `heldUntil` | `InputMaybe<Scalars['DateTime']['input']>` |
| `inImage` | `InputMaybe<Scalars['Boolean']['input']>` |
| `itemId` | `InputMaybe<Scalars['String']['input']>` |
| `itemType` | `InputMaybe<Scalars['String']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `log` | `InputMaybe<Scalars['JSON']['input']>` |
| `outcome` | `InputMaybe<Enum_Contentreport_Outcome>` |
| `page` | `InputMaybe<Scalars['String']['input']>` |
| `reason` | `InputMaybe<Enum_Contentreport_Reason>` |
| `reporterId` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Contentreport_Status>` |
| `wantsReply` | `InputMaybe<Scalars['Boolean']['input']>` |
| `words` | `InputMaybe<Scalars['String']['input']>` |

### ConventionTextInput
| Field | Type |
|-------|------|
| `conventionText` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `type` | `InputMaybe<Scalars['String']['input']>` |

### CuntryInput
| Field | Type |
|-------|------|
| `alpha2` | `InputMaybe<Scalars['String']['input']>` |
| `alpha3` | `InputMaybe<Scalars['String']['input']>` |
| `deffinitions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `flug` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `free_people` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `negotiations` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `signingNumber` | `InputMaybe<Scalars['Long']['input']>` |
| `users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### DateFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>` |
| `contains` | `InputMaybe<Scalars['Date']['input']>` |
| `containsi` | `InputMaybe<Scalars['Date']['input']>` |
| `endsWith` | `InputMaybe<Scalars['Date']['input']>` |
| `eq` | `InputMaybe<Scalars['Date']['input']>` |
| `eqi` | `InputMaybe<Scalars['Date']['input']>` |
| `gt` | `InputMaybe<Scalars['Date']['input']>` |
| `gte` | `InputMaybe<Scalars['Date']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>` |
| `lt` | `InputMaybe<Scalars['Date']['input']>` |
| `lte` | `InputMaybe<Scalars['Date']['input']>` |
| `ne` | `InputMaybe<Scalars['Date']['input']>` |
| `nei` | `InputMaybe<Scalars['Date']['input']>` |
| `not` | `InputMaybe<DateFilterInput>` |
| `notContains` | `InputMaybe<Scalars['Date']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['Date']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['Date']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['Date']['input']>` |

### DateTimeFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>` |
| `contains` | `InputMaybe<Scalars['DateTime']['input']>` |
| `containsi` | `InputMaybe<Scalars['DateTime']['input']>` |
| `endsWith` | `InputMaybe<Scalars['DateTime']['input']>` |
| `eq` | `InputMaybe<Scalars['DateTime']['input']>` |
| `eqi` | `InputMaybe<Scalars['DateTime']['input']>` |
| `gt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `gte` | `InputMaybe<Scalars['DateTime']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>` |
| `lt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `lte` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ne` | `InputMaybe<Scalars['DateTime']['input']>` |
| `nei` | `InputMaybe<Scalars['DateTime']['input']>` |
| `not` | `InputMaybe<DateTimeFilterInput>` |
| `notContains` | `InputMaybe<Scalars['DateTime']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['DateTime']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['DateTime']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['DateTime']['input']>` |

### DeaInput
| Field | Type |
|-------|------|
| `desc` | `InputMaybe<Scalars['JSON']['input']>` |
| `head` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `solutions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### DealInput
| Field | Type |
|-------|------|
| `costumers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `salers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### DecisionInput
| Field | Type |
|-------|------|
| `archEndsMembership` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archMashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `archMatanot` | `InputMaybe<Scalars['ID']['input']>` |
| `archMember` | `InputMaybe<Scalars['ID']['input']>` |
| `archMesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `archOpenMashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `archOpenMission` | `InputMaybe<Scalars['ID']['input']>` |
| `archScope` | `InputMaybe<Enum_Decision_Archscope>` |
| `archSource` | `InputMaybe<Enum_Decision_Archsource>` |
| `archWhy` | `InputMaybe<Scalars['String']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `decisionName` | `InputMaybe<Scalars['String']['input']>` |
| `discord` | `InputMaybe<Scalars['String']['input']>` |
| `drive` | `InputMaybe<Scalars['String']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `fulfillmentStep` | `InputMaybe<Scalars['ID']['input']>` |
| `github` | `InputMaybe<Scalars['String']['input']>` |
| `kind` | `InputMaybe<Enum_Decision_Kind>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `moreHours` | `InputMaybe<Scalars['ID']['input']>` |
| `negoarch` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegoarchInput>>>` |
| `negodes` | `InputMaybe<Array<InputMaybe<ComponentProjectsNegodesInput>>>` |
| `negom` | `InputMaybe<Array<InputMaybe<ComponentProjectsNegomInput>>>` |
| `negopromo` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegopromoInput>>>` |
| `negos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negostip` | `InputMaybe<Array<InputMaybe<ComponentDesisionNegostipendInput>>>` |
| `newCodeLicense` | `InputMaybe<Scalars['String']['input']>` |
| `newCodeLicenseYears` | `InputMaybe<Scalars['Int']['input']>` |
| `newDormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `newFlink` | `InputMaybe<Scalars['String']['input']>` |
| `newHours` | `InputMaybe<Scalars['Int']['input']>` |
| `newLook` | `InputMaybe<Scalars['JSON']['input']>` |
| `newNameKind` | `InputMaybe<Scalars['String']['input']>` |
| `newPlaybook` | `InputMaybe<Scalars['String']['input']>` |
| `newPromoPolicy` | `InputMaybe<Scalars['JSON']['input']>` |
| `newSlug` | `InputMaybe<Scalars['String']['input']>` |
| `newSplitRule` | `InputMaybe<Scalars['JSON']['input']>` |
| `newWlink` | `InputMaybe<Scalars['String']['input']>` |
| `newname` | `InputMaybe<Scalars['String']['input']>` |
| `newpic` | `InputMaybe<Scalars['ID']['input']>` |
| `newprides` | `InputMaybe<Scalars['String']['input']>` |
| `newpubdes` | `InputMaybe<Scalars['String']['input']>` |
| `playbookDoc` | `InputMaybe<Scalars['ID']['input']>` |
| `playbookRole` | `InputMaybe<Scalars['ID']['input']>` |
| `pluginChange` | `InputMaybe<Scalars['JSON']['input']>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `promotion` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `question` | `InputMaybe<Scalars['JSON']['input']>` |
| `questionRef` | `InputMaybe<Scalars['String']['input']>` |
| `receiptDeal` | `InputMaybe<Scalars['ID']['input']>` |
| `rikma_event` | `InputMaybe<Scalars['ID']['input']>` |
| `rikma_stake` | `InputMaybe<Scalars['ID']['input']>` |
| `sale` | `InputMaybe<Scalars['ID']['input']>` |
| `stipFunder` | `InputMaybe<Scalars['ID']['input']>` |
| `stipRecipient` | `InputMaybe<Scalars['ID']['input']>` |
| `stipendPledge` | `InputMaybe<Scalars['ID']['input']>` |
| `stipendProgram` | `InputMaybe<Scalars['ID']['input']>` |
| `swapDeadline` | `InputMaybe<Scalars['DateTime']['input']>` |
| `swapFrom` | `InputMaybe<Scalars['ID']['input']>` |
| `swapGive` | `InputMaybe<Scalars['ID']['input']>` |
| `swapPlan` | `InputMaybe<Scalars['ID']['input']>` |
| `swapSilence` | `InputMaybe<Scalars['Boolean']['input']>` |
| `swapStatus` | `InputMaybe<Enum_Decision_Swapstatus>` |
| `swapTake` | `InputMaybe<Scalars['ID']['input']>` |
| `swapTo` | `InputMaybe<Scalars['ID']['input']>` |
| `targetKind` | `InputMaybe<Enum_Decision_Targetkind>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `timtoM` | `InputMaybe<Scalars['String']['input']>` |
| `twitter` | `InputMaybe<Scalars['String']['input']>` |
| `valluesadd` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `valluesles` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `whatsapp` | `InputMaybe<Scalars['String']['input']>` |

### DeffinitionInput
| Field | Type |
|-------|------|
| `countries` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `deffinitionName` | `InputMaybe<Scalars['String']['input']>` |
| `free_people` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |

### DemoRequestInput
| Field | Type |
|-------|------|
| `callActId` | `InputMaybe<Scalars['String']['input']>` |
| `coordActId` | `InputMaybe<Scalars['String']['input']>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `goal` | `InputMaybe<Scalars['String']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `meetingId` | `InputMaybe<Scalars['String']['input']>` |
| `meetingLink` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `page` | `InputMaybe<Scalars['String']['input']>` |
| `phone` | `InputMaybe<Scalars['String']['input']>` |
| `preferredTime` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `scheduledAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `source` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Demorequest_Status>` |
| `timeMode` | `InputMaybe<Enum_Demorequest_Timemode>` |
| `track` | `InputMaybe<Enum_Demorequest_Track>` |
| `userId` | `InputMaybe<Scalars['String']['input']>` |

### DiscoveryPrefInput
| Field | Type |
|-------|------|
| `allowDrafts` | `InputMaybe<Scalars['Boolean']['input']>` |
| `allowSendFor` | `InputMaybe<Enum_Discoverypref_Allowsendfor>` |
| `channels` | `InputMaybe<Scalars['JSON']['input']>` |
| `compensationAccept` | `InputMaybe<Scalars['JSON']['input']>` |
| `externalSearch` | `InputMaybe<Scalars['Boolean']['input']>` |
| `maxPerWeek` | `InputMaybe<Scalars['Int']['input']>` |
| `mode` | `InputMaybe<Enum_Discoverypref_Mode>` |
| `offering` | `InputMaybe<Scalars['String']['input']>` |
| `seeking` | `InputMaybe<Scalars['String']['input']>` |
| `user` | `InputMaybe<Scalars['ID']['input']>` |

### EventRegistrationInput
| Field | Type |
|-------|------|
| `answers` | `InputMaybe<Scalars['JSON']['input']>` |
| `consentAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `consentText` | `InputMaybe<Scalars['String']['input']>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `event` | `InputMaybe<Scalars['ID']['input']>` |
| `joinedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `lead` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `phone` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `ref` | `InputMaybe<Scalars['String']['input']>` |
| `sent` | `InputMaybe<Scalars['JSON']['input']>` |
| `sessionKey` | `InputMaybe<Scalars['String']['input']>` |
| `sourceUrl` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Eventregistration_Status>` |
| `token` | `InputMaybe<Scalars['String']['input']>` |
| `user` | `InputMaybe<Scalars['ID']['input']>` |
| `utm` | `InputMaybe<Scalars['JSON']['input']>` |

### FileInfoInput
| Field | Type |
|-------|------|
| `alternativeText` | `InputMaybe<Scalars['String']['input']>` |
| `caption` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |

### FiltertagInput
| Field | Type |
|-------|------|
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### FiniapruvalInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finnished_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `isTimerSave` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iskvua` | `InputMaybe<Scalars['Boolean']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `missname` | `InputMaybe<Scalars['String']['input']>` |
| `month` | `InputMaybe<Scalars['Date']['input']>` |
| `noofhours` | `InputMaybe<Scalars['Float']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `timer` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `what` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |

### FinnishedMissionInput
| Field | Type |
|-------|------|
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `finiapruvals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `finish` | `InputMaybe<Scalars['DateTime']['input']>` |
| `hearotMeyuchadot` | `InputMaybe<Scalars['String']['input']>` |
| `idYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isFinished` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isNotFinished` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isglobal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iskvua` | `InputMaybe<Scalars['Boolean']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `mission` | `InputMaybe<Scalars['ID']['input']>` |
| `missionName` | `InputMaybe<Scalars['String']['input']>` |
| `month` | `InputMaybe<Scalars['Date']['input']>` |
| `noofhours` | `InputMaybe<Scalars['Float']['input']>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `total` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `what` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |

### FloatFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>` |
| `contains` | `InputMaybe<Scalars['Float']['input']>` |
| `containsi` | `InputMaybe<Scalars['Float']['input']>` |
| `endsWith` | `InputMaybe<Scalars['Float']['input']>` |
| `eq` | `InputMaybe<Scalars['Float']['input']>` |
| `eqi` | `InputMaybe<Scalars['Float']['input']>` |
| `gt` | `InputMaybe<Scalars['Float']['input']>` |
| `gte` | `InputMaybe<Scalars['Float']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>` |
| `lt` | `InputMaybe<Scalars['Float']['input']>` |
| `lte` | `InputMaybe<Scalars['Float']['input']>` |
| `ne` | `InputMaybe<Scalars['Float']['input']>` |
| `nei` | `InputMaybe<Scalars['Float']['input']>` |
| `not` | `InputMaybe<FloatFilterInput>` |
| `notContains` | `InputMaybe<Scalars['Float']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['Float']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['Float']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['Float']['input']>` |

### ForumInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askm` | `InputMaybe<Scalars['ID']['input']>` |
| `asks` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askwant` | `InputMaybe<Scalars['ID']['input']>` |
| `decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `done` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finiapruvals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `forum_last_seens` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `haluka` | `InputMaybe<Scalars['ID']['input']>` |
| `lead` | `InputMaybe<Scalars['ID']['input']>` |
| `maaps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `matanotpend` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `messages` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pgisha` | `InputMaybe<Scalars['ID']['input']>` |
| `pmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `project_plan_boards` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson_proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirutpend` | `InputMaybe<Scalars['ID']['input']>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `spec` | `InputMaybe<Enum_Forum_Spec>` |
| `subject` | `InputMaybe<Scalars['String']['input']>` |

### ForumLastSeenInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `lastReadAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### FulfillmentStepInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `batching` | `InputMaybe<Enum_Fulfillmentstep_Batching>` |
| `consentState` | `InputMaybe<Enum_Fulfillmentstep_Consentstate>` |
| `consentedBy` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `dueHours` | `InputMaybe<Scalars['Int']['input']>` |
| `effect` | `InputMaybe<Enum_Fulfillmentstep_Effect>` |
| `exportAddress` | `InputMaybe<Scalars['Boolean']['input']>` |
| `fields` | `InputMaybe<Scalars['JSON']['input']>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `member` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `per` | `InputMaybe<Enum_Fulfillmentstep_Per>` |
| `position` | `InputMaybe<Scalars['Int']['input']>` |
| `product_variants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `routing` | `InputMaybe<Enum_Fulfillmentstep_Routing>` |
| `scope` | `InputMaybe<Enum_Fulfillmentstep_Scope>` |
| `tafkidim` | `InputMaybe<Scalars['ID']['input']>` |
| `target` | `InputMaybe<Enum_Fulfillmentstep_Target>` |
| `waveAt` | `InputMaybe<Scalars['String']['input']>` |
| `when` | `InputMaybe<Scalars['JSON']['input']>` |

### FxRateInput
| Field | Type |
|-------|------|
| `base` | `InputMaybe<Scalars['String']['input']>` |
| `date` | `InputMaybe<Scalars['String']['input']>` |
| `fetchedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `rates` | `InputMaybe<Scalars['JSON']['input']>` |
| `source` | `InputMaybe<Scalars['String']['input']>` |

### GrowthProspectInput
| Field | Type |
|-------|------|
| `activity` | `InputMaybe<Scalars['JSON']['input']>` |
| `category` | `InputMaybe<Scalars['String']['input']>` |
| `city` | `InputMaybe<Scalars['String']['input']>` |
| `country` | `InputMaybe<Scalars['String']['input']>` |
| `createdByUid` | `InputMaybe<Scalars['String']['input']>` |
| `dedupeKeys` | `InputMaybe<Scalars['JSON']['input']>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `fieldSources` | `InputMaybe<Scalars['JSON']['input']>` |
| `followUpAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `furthest` | `InputMaybe<Enum_Growthprospect_Furthest>` |
| `keywords` | `InputMaybe<Scalars['JSON']['input']>` |
| `lang` | `InputMaybe<Enum_Growthprospect_Lang>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `nextAction` | `InputMaybe<Scalars['String']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `onboarding` | `InputMaybe<Scalars['JSON']['input']>` |
| `openedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `outreach` | `InputMaybe<Scalars['JSON']['input']>` |
| `phone` | `InputMaybe<Scalars['String']['input']>` |
| `profile` | `InputMaybe<Scalars['JSON']['input']>` |
| `region` | `InputMaybe<Scalars['String']['input']>` |
| `research` | `InputMaybe<Scalars['JSON']['input']>` |
| `rikmaId` | `InputMaybe<Scalars['String']['input']>` |
| `services` | `InputMaybe<Scalars['JSON']['input']>` |
| `size` | `InputMaybe<Scalars['String']['input']>` |
| `sources` | `InputMaybe<Scalars['JSON']['input']>` |
| `stage` | `InputMaybe<Enum_Growthprospect_Stage>` |
| `stageChangedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `uid` | `InputMaybe<Scalars['String']['input']>` |
| `website` | `InputMaybe<Scalars['String']['input']>` |

### HaamadaInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<Scalars['Float']['input']>` |
| `comition` | `InputMaybe<Scalars['Float']['input']>` |
| `haamadapruv` | `InputMaybe<Scalars['ID']['input']>` |
| `isReturned` | `InputMaybe<Scalars['Boolean']['input']>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `rikmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### HaamadapruvInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `haamada` | `InputMaybe<Scalars['ID']['input']>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### HalukaInput
| Field | Type |
|-------|------|
| `adjustDirection` | `InputMaybe<Enum_Haluka_Adjustdirection>` |
| `adjustReason` | `InputMaybe<Scalars['String']['input']>` |
| `amount` | `InputMaybe<Scalars['Float']['input']>` |
| `autoApproved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `chatre` | `InputMaybe<Array<InputMaybe<ComponentProjectsChatreInput>>>` |
| `confirmed` | `InputMaybe<Scalars['Boolean']['input']>` |
| `dueAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `isSiteShare` | `InputMaybe<Scalars['Boolean']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `overdueAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposedAmount` | `InputMaybe<Scalars['Float']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson_share` | `InputMaybe<Scalars['ID']['input']>` |
| `recive_project` | `InputMaybe<Scalars['ID']['input']>` |
| `senderconf` | `InputMaybe<Scalars['Boolean']['input']>` |
| `settledAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `settledBy` | `InputMaybe<Enum_Haluka_Settledby>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `site_share_contribution` | `InputMaybe<Scalars['ID']['input']>` |
| `source_tosplit` | `InputMaybe<Scalars['ID']['input']>` |
| `stipend_payment` | `InputMaybe<Scalars['ID']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `topUpOf` | `InputMaybe<Scalars['ID']['input']>` |
| `topUps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `tosplit` | `InputMaybe<Scalars['ID']['input']>` |
| `transfer` | `InputMaybe<Scalars['JSON']['input']>` |
| `transferStatus` | `InputMaybe<Enum_Haluka_Transferstatus>` |
| `userrecive` | `InputMaybe<Scalars['ID']['input']>` |
| `usersend` | `InputMaybe<Scalars['ID']['input']>` |
| `ushar` | `InputMaybe<Scalars['Boolean']['input']>` |
| `want` | `InputMaybe<Scalars['ID']['input']>` |

### HatzaaInput
| Field | Type |
|-------|------|
| `noofhours` | `InputMaybe<Scalars['Float']['input']>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `perhoure` | `InputMaybe<Scalars['Float']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `untilwhen` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### HazbaahInput
| Field | Type |
|-------|------|
| `approved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### IdFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `contains` | `InputMaybe<Scalars['ID']['input']>` |
| `containsi` | `InputMaybe<Scalars['ID']['input']>` |
| `endsWith` | `InputMaybe<Scalars['ID']['input']>` |
| `eq` | `InputMaybe<Scalars['ID']['input']>` |
| `eqi` | `InputMaybe<Scalars['ID']['input']>` |
| `gt` | `InputMaybe<Scalars['ID']['input']>` |
| `gte` | `InputMaybe<Scalars['ID']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `lt` | `InputMaybe<Scalars['ID']['input']>` |
| `lte` | `InputMaybe<Scalars['ID']['input']>` |
| `ne` | `InputMaybe<Scalars['ID']['input']>` |
| `nei` | `InputMaybe<Scalars['ID']['input']>` |
| `not` | `InputMaybe<IdFilterInput>` |
| `notContains` | `InputMaybe<Scalars['ID']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['ID']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['ID']['input']>` |

### IntFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>` |
| `contains` | `InputMaybe<Scalars['Int']['input']>` |
| `containsi` | `InputMaybe<Scalars['Int']['input']>` |
| `endsWith` | `InputMaybe<Scalars['Int']['input']>` |
| `eq` | `InputMaybe<Scalars['Int']['input']>` |
| `eqi` | `InputMaybe<Scalars['Int']['input']>` |
| `gt` | `InputMaybe<Scalars['Int']['input']>` |
| `gte` | `InputMaybe<Scalars['Int']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>` |
| `lt` | `InputMaybe<Scalars['Int']['input']>` |
| `lte` | `InputMaybe<Scalars['Int']['input']>` |
| `ne` | `InputMaybe<Scalars['Int']['input']>` |
| `nei` | `InputMaybe<Scalars['Int']['input']>` |
| `not` | `InputMaybe<IntFilterInput>` |
| `notContains` | `InputMaybe<Scalars['Int']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['Int']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['Int']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['Int']['input']>` |

### IssueInput
| Field | Type |
|-------|------|
| `clauses` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negotiation` | `InputMaybe<Scalars['ID']['input']>` |
| `order` | `InputMaybe<Scalars['Int']['input']>` |
| `origin` | `InputMaybe<Enum_Issue_Origin>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `title` | `InputMaybe<Scalars['String']['input']>` |

### JsonFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>` |
| `contains` | `InputMaybe<Scalars['JSON']['input']>` |
| `containsi` | `InputMaybe<Scalars['JSON']['input']>` |
| `endsWith` | `InputMaybe<Scalars['JSON']['input']>` |
| `eq` | `InputMaybe<Scalars['JSON']['input']>` |
| `eqi` | `InputMaybe<Scalars['JSON']['input']>` |
| `gt` | `InputMaybe<Scalars['JSON']['input']>` |
| `gte` | `InputMaybe<Scalars['JSON']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>` |
| `lt` | `InputMaybe<Scalars['JSON']['input']>` |
| `lte` | `InputMaybe<Scalars['JSON']['input']>` |
| `ne` | `InputMaybe<Scalars['JSON']['input']>` |
| `nei` | `InputMaybe<Scalars['JSON']['input']>` |
| `not` | `InputMaybe<JsonFilterInput>` |
| `notContains` | `InputMaybe<Scalars['JSON']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['JSON']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['JSON']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['JSON']['input']>` |

### LeadActivityInput
| Field | Type |
|-------|------|
| `actor` | `InputMaybe<Scalars['ID']['input']>` |
| `at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `body` | `InputMaybe<Scalars['String']['input']>` |
| `direction` | `InputMaybe<Enum_Leadactivity_Direction>` |
| `fromStatus` | `InputMaybe<Scalars['String']['input']>` |
| `kind` | `InputMaybe<Enum_Leadactivity_Kind>` |
| `lead` | `InputMaybe<Scalars['ID']['input']>` |
| `meetingId` | `InputMaybe<Scalars['String']['input']>` |
| `toStatus` | `InputMaybe<Scalars['String']['input']>` |

### LeadInput
| Field | Type |
|-------|------|
| `act` | `InputMaybe<Scalars['ID']['input']>` |
| `activities` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `address` | `InputMaybe<Scalars['String']['input']>` |
| `anonymizedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `city` | `InputMaybe<Scalars['String']['input']>` |
| `consentAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `consentText` | `InputMaybe<Scalars['String']['input']>` |
| `currencyCode` | `InputMaybe<Scalars['String']['input']>` |
| `customer_user` | `InputMaybe<Scalars['ID']['input']>` |
| `dedupeKey` | `InputMaybe<Scalars['String']['input']>` |
| `details` | `InputMaybe<Scalars['JSON']['input']>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `estimatedValue` | `InputMaybe<Scalars['Float']['input']>` |
| `externalId` | `InputMaybe<Scalars['String']['input']>` |
| `followUpAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `lastActivityAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `message` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `nextAction` | `InputMaybe<Scalars['String']['input']>` |
| `orders` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `organization` | `InputMaybe<Scalars['String']['input']>` |
| `owner` | `InputMaybe<Scalars['ID']['input']>` |
| `pausedNote` | `InputMaybe<Scalars['String']['input']>` |
| `pausedReason` | `InputMaybe<Enum_Lead_Pausedreason>` |
| `phone` | `InputMaybe<Scalars['String']['input']>` |
| `previousLead` | `InputMaybe<Scalars['ID']['input']>` |
| `products` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `source` | `InputMaybe<Enum_Lead_Source>` |
| `sourceKey` | `InputMaybe<Scalars['ID']['input']>` |
| `sourceLabel` | `InputMaybe<Scalars['String']['input']>` |
| `sourceUrl` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Lead_Status>` |
| `utm` | `InputMaybe<Scalars['JSON']['input']>` |
| `variant` | `InputMaybe<Scalars['ID']['input']>` |

### LongFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>` |
| `contains` | `InputMaybe<Scalars['Long']['input']>` |
| `containsi` | `InputMaybe<Scalars['Long']['input']>` |
| `endsWith` | `InputMaybe<Scalars['Long']['input']>` |
| `eq` | `InputMaybe<Scalars['Long']['input']>` |
| `eqi` | `InputMaybe<Scalars['Long']['input']>` |
| `gt` | `InputMaybe<Scalars['Long']['input']>` |
| `gte` | `InputMaybe<Scalars['Long']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>` |
| `lt` | `InputMaybe<Scalars['Long']['input']>` |
| `lte` | `InputMaybe<Scalars['Long']['input']>` |
| `ne` | `InputMaybe<Scalars['Long']['input']>` |
| `nei` | `InputMaybe<Scalars['Long']['input']>` |
| `not` | `InputMaybe<LongFilterInput>` |
| `notContains` | `InputMaybe<Scalars['Long']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['Long']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['Long']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['Long']['input']>` |

### MaagadInput
| Field | Type |
|-------|------|
| `canonical_desc` | `InputMaybe<Scalars['String']['input']>` |
| `categories` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `chat_forum` | `InputMaybe<Scalars['ID']['input']>` |
| `frequency` | `InputMaybe<Scalars['String']['input']>` |
| `lat` | `InputMaybe<Scalars['Float']['input']>` |
| `lng` | `InputMaybe<Scalars['Float']['input']>` |
| `members` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `offers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `origin` | `InputMaybe<Enum_Maagad_Origin>` |
| `pinecone_id` | `InputMaybe<Scalars['String']['input']>` |
| `process` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `radius` | `InputMaybe<Scalars['Long']['input']>` |
| `ratsons` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `scope` | `InputMaybe<Enum_Maagad_Scope>` |
| `status_maagad` | `InputMaybe<Enum_Maagad_Status_Maagad>` |
| `vallues` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `viability_hint` | `InputMaybe<Scalars['Int']['input']>` |

### MaagadMemberInput
| Field | Type |
|-------|------|
| `amount_paid` | `InputMaybe<Scalars['Float']['input']>` |
| `atcost_ceiling` | `InputMaybe<Scalars['Float']['input']>` |
| `envelope_at_sign` | `InputMaybe<Scalars['Float']['input']>` |
| `joinedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `leftAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `maagad` | `InputMaybe<Scalars['ID']['input']>` |
| `options` | `InputMaybe<Scalars['JSON']['input']>` |
| `price_window_until` | `InputMaybe<Scalars['DateTime']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `refund_due` | `InputMaybe<Scalars['Float']['input']>` |
| `sheirutpend` | `InputMaybe<Scalars['ID']['input']>` |
| `signedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `signed_offer` | `InputMaybe<Scalars['ID']['input']>` |
| `sponsor` | `InputMaybe<Scalars['Boolean']['input']>` |
| `status_member` | `InputMaybe<Enum_Maagadmember_Status_Member>` |
| `user` | `InputMaybe<Scalars['ID']['input']>` |
| `visibility` | `InputMaybe<Enum_Maagadmember_Visibility>` |
| `waitingSince` | `InputMaybe<Scalars['DateTime']['input']>` |

### MaagadOfferInput
| Field | Type |
|-------|------|
| `below_min_mode` | `InputMaybe<Enum_Maagadoffer_Below_Min_Mode>` |
| `cancellation_terms` | `InputMaybe<Scalars['String']['input']>` |
| `currency` | `InputMaybe<Scalars['ID']['input']>` |
| `cycle_terms` | `InputMaybe<Scalars['JSON']['input']>` |
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `maagad` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `max_participants` | `InputMaybe<Scalars['Int']['input']>` |
| `min_participants` | `InputMaybe<Scalars['Int']['input']>` |
| `options` | `InputMaybe<Scalars['JSON']['input']>` |
| `price_announced` | `InputMaybe<Scalars['Float']['input']>` |
| `price_current` | `InputMaybe<Scalars['Float']['input']>` |
| `price_envelope` | `InputMaybe<Scalars['Float']['input']>` |
| `price_lock_at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `price_notice_until` | `InputMaybe<Scalars['DateTime']['input']>` |
| `price_tiers` | `InputMaybe<Scalars['JSON']['input']>` |
| `proposer_project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposer_user` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `recurrence` | `InputMaybe<Enum_Maagadoffer_Recurrence>` |
| `sign_deadline` | `InputMaybe<Scalars['DateTime']['input']>` |
| `signed_count` | `InputMaybe<Scalars['Int']['input']>` |
| `signed_members` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `status_offer` | `InputMaybe<Enum_Maagadoffer_Status_Offer>` |
| `title` | `InputMaybe<Scalars['String']['input']>` |
| `unit_price` | `InputMaybe<Scalars['Float']['input']>` |

### MaapInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `cycleEnd` | `InputMaybe<Scalars['DateTime']['input']>` |
| `cycleIndex` | `InputMaybe<Scalars['Int']['input']>` |
| `cycleStart` | `InputMaybe<Scalars['DateTime']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `isAcceptanceMaap` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isSelfProposal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `negos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pmash` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quantityDelivered` | `InputMaybe<Scalars['Float']['input']>` |
| `rikmash` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut_fulfillments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sp` | `InputMaybe<Scalars['ID']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `unit` | `InputMaybe<Enum_Maap_Unit>` |
| `unitPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### MachshirInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `jsoni` | `InputMaybe<Scalars['JSON']['input']>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### MashaabimInput
| Field | Type |
|-------|------|
| `bakashas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `kindOf` | `InputMaybe<Enum_Mashaabim_Kindof>` |
| `linkto` | `InputMaybe<Scalars['String']['input']>` |
| `mashabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `negos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratsons` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `users_permissions_users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### MashabetahalichInput
| Field | Type |
|-------|------|
| `accounting` | `InputMaybe<Enum_Mashabetahalich_Accounting>` |
| `allowOverdelivery` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archiveEffectiveFrom` | `InputMaybe<Scalars['DateTime']['input']>` |
| `archive_decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `currency` | `InputMaybe<Scalars['ID']['input']>` |
| `cycleSize` | `InputMaybe<Scalars['Int']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `dormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `end` | `InputMaybe<Scalars['DateTime']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `finnished` | `InputMaybe<Scalars['Boolean']['input']>` |
| `forappruval` | `InputMaybe<Scalars['Boolean']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hoursassigned` | `InputMaybe<Scalars['Float']['input']>` |
| `howmanyhoursalready` | `InputMaybe<Scalars['Float']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isStipend` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kindOf` | `InputMaybe<Enum_Mashabetahalich_Kindof>` |
| `lifecycle` | `InputMaybe<Enum_Mashabetahalich_Lifecycle>` |
| `lowStockAt` | `InputMaybe<Scalars['Float']['input']>` |
| `maaps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot_recipe_resources` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `owner_project` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `pmash` | `InputMaybe<Scalars['ID']['input']>` |
| `pricePerUnit` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quantityAssigned` | `InputMaybe<Scalars['Float']['input']>` |
| `quantityConsumed` | `InputMaybe<Scalars['Float']['input']>` |
| `quantityDelivered` | `InputMaybe<Scalars['Float']['input']>` |
| `recurring` | `InputMaybe<Scalars['Boolean']['input']>` |
| `reservedQuantity` | `InputMaybe<Scalars['Float']['input']>` |
| `rikmash` | `InputMaybe<Scalars['ID']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status_mashab` | `InputMaybe<Enum_Mashabetahalich_Status_Mashab>` |
| `stipend_pledge` | `InputMaybe<Scalars['ID']['input']>` |
| `summarizeOnClose` | `InputMaybe<Scalars['Boolean']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `timers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `unit` | `InputMaybe<Enum_Mashabetahalich_Unit>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### MatanotInput
| Field | Type |
|-------|------|
| `appruved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archiveEffectiveFrom` | `InputMaybe<Scalars['DateTime']['input']>` |
| `archive_decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `attributes` | `InputMaybe<Scalars['JSON']['input']>` |
| `bakashas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `categories` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `currency` | `InputMaybe<Scalars['ID']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `deliveryOptions` | `InputMaybe<Scalars['JSON']['input']>` |
| `desc` | `InputMaybe<Scalars['String']['input']>` |
| `discoveryKeywords` | `InputMaybe<Scalars['String']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `estimatedPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `externalKey` | `InputMaybe<Scalars['String']['input']>` |
| `finnishDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `fixPrice` | `InputMaybe<Scalars['Boolean']['input']>` |
| `hasVariants` | `InputMaybe<Scalars['Boolean']['input']>` |
| `hideFromDiscovery` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kindOf` | `InputMaybe<Enum_Matanot_Kindof>` |
| `lat` | `InputMaybe<Scalars['Float']['input']>` |
| `leadTimeHours` | `InputMaybe<Scalars['Int']['input']>` |
| `lifecycle` | `InputMaybe<Enum_Matanot_Lifecycle>` |
| `lng` | `InputMaybe<Scalars['Float']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `lowStockAt` | `InputMaybe<Scalars['Float']['input']>` |
| `marginPct` | `InputMaybe<Scalars['Float']['input']>` |
| `mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot_recipe_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot_recipe_resources` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanotpend` | `InputMaybe<Scalars['ID']['input']>` |
| `maxOrder` | `InputMaybe<Scalars['Float']['input']>` |
| `maxsaleyearone` | `InputMaybe<Scalars['Float']['input']>` |
| `maxsaleyearsec` | `InputMaybe<Scalars['Float']['input']>` |
| `minOrder` | `InputMaybe<Scalars['Float']['input']>` |
| `minsaleyearone` | `InputMaybe<Scalars['Float']['input']>` |
| `minsaleyearsec` | `InputMaybe<Scalars['Float']['input']>` |
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `negos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `oneForeProject` | `InputMaybe<Scalars['Boolean']['input']>` |
| `options` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `origin` | `InputMaybe<Enum_Matanot_Origin>` |
| `owner_user` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pic` | `InputMaybe<Scalars['ID']['input']>` |
| `pics` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `priceMax` | `InputMaybe<Scalars['Float']['input']>` |
| `priceMin` | `InputMaybe<Scalars['Float']['input']>` |
| `pricingMode` | `InputMaybe<Enum_Matanot_Pricingmode>` |
| `process` | `InputMaybe<Scalars['ID']['input']>` |
| `projectcreates` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quant` | `InputMaybe<Scalars['Float']['input']>` |
| `radius` | `InputMaybe<Scalars['Long']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratsons` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sale` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sales` | `InputMaybe<Scalars['Float']['input']>` |
| `sheirut_fulfillments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirutpends` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `shopNote` | `InputMaybe<Scalars['String']['input']>` |
| `source_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sp` | `InputMaybe<Scalars['ID']['input']>` |
| `startDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status_of_voting` | `InputMaybe<Enum_Matanot_Status_Of_Voting>` |
| `stockTotal` | `InputMaybe<Scalars['Float']['input']>` |
| `stockUnlimited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `unit` | `InputMaybe<Scalars['String']['input']>` |
| `unlimited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `variantAxes` | `InputMaybe<Scalars['JSON']['input']>` |
| `variants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### MatanotRecipeMissionInput
| Field | Type |
|-------|------|
| `assignedMember` | `InputMaybe<Scalars['ID']['input']>` |
| `atCustomer` | `InputMaybe<Scalars['Boolean']['input']>` |
| `costShape` | `InputMaybe<Enum_Matanotrecipemission_Costshape>` |
| `hoursPerUnit` | `InputMaybe<Scalars['Float']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `mode` | `InputMaybe<Enum_Matanotrecipemission_Mode>` |
| `nego` | `InputMaybe<Scalars['ID']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `partof` | `InputMaybe<Scalars['ID']['input']>` |
| `pendm` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratePerHour` | `InputMaybe<Scalars['Float']['input']>` |
| `stepCapacity` | `InputMaybe<Scalars['Int']['input']>` |
| `unitsPerProduct` | `InputMaybe<Scalars['Float']['input']>` |

### MatanotRecipeResourceInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archivedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `assignedMember` | `InputMaybe<Scalars['ID']['input']>` |
| `atCustomer` | `InputMaybe<Scalars['Boolean']['input']>` |
| `costShape` | `InputMaybe<Enum_Matanotreciperesource_Costshape>` |
| `kindOf` | `InputMaybe<Enum_Matanotreciperesource_Kindof>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `mode` | `InputMaybe<Enum_Matanotreciperesource_Mode>` |
| `nego` | `InputMaybe<Scalars['ID']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `pmash` | `InputMaybe<Scalars['ID']['input']>` |
| `priceMode` | `InputMaybe<Enum_Matanotreciperesource_Pricemode>` |
| `pricePerUnit` | `InputMaybe<Scalars['Float']['input']>` |
| `product_variant` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quantityPerUnit` | `InputMaybe<Scalars['Float']['input']>` |
| `stepCapacity` | `InputMaybe<Scalars['Int']['input']>` |

### MatanotpendInput
| Field | Type |
|-------|------|
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `negos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `resolvedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status_pend` | `InputMaybe<Enum_Matanotpend_Status_Pend>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### MatbeaInput
| Field | Type |
|-------|------|
| `code` | `InputMaybe<Scalars['String']['input']>` |
| `halukas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `simbol` | `InputMaybe<Scalars['String']['input']>` |
| `stipend_payments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_programs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### MatchSuggestionInput
| Field | Type |
|-------|------|
| `kind` | `InputMaybe<Enum_Matchsuggestion_Kind>` |
| `matchedOn` | `InputMaybe<Scalars['JSON']['input']>` |
| `notifiedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `score` | `InputMaybe<Scalars['Int']['input']>` |
| `source` | `InputMaybe<Enum_Matchsuggestion_Source>` |
| `status` | `InputMaybe<Enum_Matchsuggestion_Status>` |
| `user` | `InputMaybe<Scalars['ID']['input']>` |

### MesimabetahalichInput
| Field | Type |
|-------|------|
| `activeTimer` | `InputMaybe<Scalars['ID']['input']>` |
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `admaticedai` | `InputMaybe<Scalars['DateTime']['input']>` |
| `archiveEffectiveFrom` | `InputMaybe<Scalars['DateTime']['input']>` |
| `archive_decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `baseRate` | `InputMaybe<Scalars['Float']['input']>` |
| `dates` | `InputMaybe<Scalars['DateTime']['input']>` |
| `decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `dormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `finiapruvals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `finnished` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finnished_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `forappruval` | `InputMaybe<Scalars['Boolean']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hearotMeyuchadot` | `InputMaybe<Scalars['String']['input']>` |
| `hoursassinged` | `InputMaybe<Scalars['Float']['input']>` |
| `howmanyhoursalready` | `InputMaybe<Scalars['Float']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isglobal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iskvua` | `InputMaybe<Scalars['Boolean']['input']>` |
| `lifecycle` | `InputMaybe<Enum_Mesimabetahalich_Lifecycle>` |
| `matanot_recipe_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mission` | `InputMaybe<Scalars['ID']['input']>` |
| `monter` | `InputMaybe<Array<InputMaybe<ComponentNewMonterInput>>>` |
| `monters` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `privatlinks` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publicklinks` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `seeders` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirut_fulfillments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `shiftRules` | `InputMaybe<Scalars['JSON']['input']>` |
| `shiftRulesAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `shiftsMax` | `InputMaybe<Scalars['Int']['input']>` |
| `shiftsMin` | `InputMaybe<Scalars['Int']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Scalars['Int']['input']>` |
| `stipendCostShare` | `InputMaybe<Scalars['Float']['input']>` |
| `stipendFunder` | `InputMaybe<Scalars['ID']['input']>` |
| `stipendMode` | `InputMaybe<Enum_Mesimabetahalich_Stipendmode>` |
| `stipendRate` | `InputMaybe<Scalars['Float']['input']>` |
| `stipend_pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stname` | `InputMaybe<Scalars['String']['input']>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `timegramas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `timer` | `InputMaybe<Scalars['Float']['input']>` |
| `timers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `totalHoursSaved` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `zohars` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### MessageInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `content` | `InputMaybe<Scalars['String']['input']>` |
| `editHistory` | `InputMaybe<Array<InputMaybe<ComponentNewEditsInput>>>` |
| `fid` | `InputMaybe<Scalars['Int']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `guestName` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `raplyTo` | `InputMaybe<Scalars['ID']['input']>` |
| `replys` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `seen` | `InputMaybe<Array<InputMaybe<ComponentNewSeenInput>>>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `via` | `InputMaybe<Enum_Message_Via>` |
| `when` | `InputMaybe<Scalars['DateTime']['input']>` |

### MissionInput
| Field | Type |
|-------|------|
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `embedding_id` | `InputMaybe<Scalars['String']['input']>` |
| `finnished_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `kindOf` | `InputMaybe<Enum_Mission_Kindof>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `missionName` | `InputMaybe<Scalars['String']['input']>` |
| `mission_offers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratsons` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `skills` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `synonyms` | `InputMaybe<Scalars['JSON']['input']>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `usage_count` | `InputMaybe<Scalars['Int']['input']>` |
| `users_can_do` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `work_ways` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### MissionOfferInput
| Field | Type |
|-------|------|
| `active` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `currency` | `InputMaybe<Scalars['ID']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `hours` | `InputMaybe<Scalars['Float']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `mission` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ModeInput
| Field | Type |
|-------|------|
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `yat` | `InputMaybe<Scalars['ID']['input']>` |

### MonterInput
| Field | Type |
|-------|------|
| `ani` | `InputMaybe<Scalars['String']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `done` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finish` | `InputMaybe<Scalars['DateTime']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `sale` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `want` | `InputMaybe<Scalars['ID']['input']>` |

### NegoInput
| Field | Type |
|-------|------|
| `acceptedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `des` | `InputMaybe<Scalars['JSON']['input']>` |
| `fixprice` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kindOf` | `InputMaybe<Enum_Nego_Kindof>` |
| `location` | `InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>` |
| `maap` | `InputMaybe<Scalars['ID']['input']>` |
| `mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `matanotpend` | `InputMaybe<Scalars['ID']['input']>` |
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `proposedHours` | `InputMaybe<Scalars['Float']['input']>` |
| `proposedPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `proposedQuantity` | `InputMaybe<Scalars['Float']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quant` | `InputMaybe<Scalars['Float']['input']>` |
| `ratson_proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `recipeMission` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `recipeResource` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `rejectedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### NegoMashInput
| Field | Type |
|-------|------|
| `askm` | `InputMaybe<Scalars['ID']['input']>` |
| `cycleSize` | `InputMaybe<Scalars['Int']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `easy` | `InputMaybe<Scalars['Float']['input']>` |
| `hm` | `InputMaybe<Scalars['Float']['input']>` |
| `isOriginal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kindOf` | `InputMaybe<Enum_Negomash_Kindof>` |
| `linkto` | `InputMaybe<Scalars['String']['input']>` |
| `location` | `InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `ordern` | `InputMaybe<Scalars['Int']['input']>` |
| `pmash` | `InputMaybe<Scalars['ID']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `proposedBy` | `InputMaybe<Enum_Negomash_Proposedby>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `recurring` | `InputMaybe<Scalars['Boolean']['input']>` |
| `spnot` | `InputMaybe<Scalars['String']['input']>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sqadualedf` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Negomash_Status>` |
| `users` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### NegopendmissionInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ask` | `InputMaybe<Scalars['ID']['input']>` |
| `baseRate` | `InputMaybe<Scalars['Float']['input']>` |
| `date` | `InputMaybe<Scalars['DateTime']['input']>` |
| `dates` | `InputMaybe<Scalars['DateTime']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `filds` | `InputMaybe<ComponentNewNegoInput>` |
| `hearotMeyuchadot` | `InputMaybe<Scalars['String']['input']>` |
| `howMany` | `InputMaybe<Scalars['Long']['input']>` |
| `isMonth` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isOriginal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isRishon` | `InputMaybe<Scalars['Boolean']['input']>` |
| `location` | `InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `noofhours` | `InputMaybe<Scalars['Float']['input']>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `ordern` | `InputMaybe<Scalars['Int']['input']>` |
| `pendm` | `InputMaybe<Scalars['ID']['input']>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `proposedBy` | `InputMaybe<Enum_Negopendmission_Proposedby>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `shiftPattern` | `InputMaybe<Scalars['JSON']['input']>` |
| `shiftsMax` | `InputMaybe<Scalars['Int']['input']>` |
| `shiftsMin` | `InputMaybe<Scalars['Int']['input']>` |
| `skills` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `status` | `InputMaybe<Enum_Negopendmission_Status>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `total` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `work_ways` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### NegotiationInput
| Field | Type |
|-------|------|
| `arguments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `clauses` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `createdByEmail` | `InputMaybe<Scalars['String']['input']>` |
| `creator` | `InputMaybe<Scalars['ID']['input']>` |
| `cuntries` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `currentRound` | `InputMaybe<Scalars['Int']['input']>` |
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `isLocal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `issues` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `maxRounds` | `InputMaybe<Scalars['Int']['input']>` |
| `ownerExternalId` | `InputMaybe<Scalars['String']['input']>` |
| `participants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `positions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `resolution` | `InputMaybe<Scalars['JSON']['input']>` |
| `scaleMax` | `InputMaybe<Scalars['Int']['input']>` |
| `scaleMin` | `InputMaybe<Scalars['Int']['input']>` |
| `shareToken` | `InputMaybe<Scalars['String']['input']>` |
| `sourceId` | `InputMaybe<Scalars['String']['input']>` |
| `sourceMeta` | `InputMaybe<Scalars['JSON']['input']>` |
| `sourceType` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Negotiation_Status>` |
| `topic` | `InputMaybe<Scalars['String']['input']>` |
| `visibility` | `InputMaybe<Enum_Negotiation_Visibility>` |

### NoticeDismissalInput
| Field | Type |
|-------|------|
| `noticeKey` | `InputMaybe<Scalars['String']['input']>` |
| `until` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### NoticePrefInput
| Field | Type |
|-------|------|
| `lastSeenAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `milon` | `InputMaybe<Scalars['JSON']['input']>` |
| `mutedProjects` | `InputMaybe<Scalars['JSON']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### OpenMashaabimInput
| Field | Type |
|-------|------|
| `archiveEffectiveFrom` | `InputMaybe<Scalars['DateTime']['input']>` |
| `archive_decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `askms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `backfill` | `InputMaybe<Scalars['JSON']['input']>` |
| `cycleSize` | `InputMaybe<Scalars['Int']['input']>` |
| `declinedsps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `dormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `easy` | `InputMaybe<Scalars['Float']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `extractedKey` | `InputMaybe<Scalars['String']['input']>` |
| `haamadapruvs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `haamadas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hm` | `InputMaybe<Scalars['Float']['input']>` |
| `howMeny` | `InputMaybe<Scalars['Long']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kindOf` | `InputMaybe<Enum_Openmashaabim_Kindof>` |
| `lifecycle` | `InputMaybe<Enum_Openmashaabim_Lifecycle>` |
| `linkto` | `InputMaybe<Scalars['String']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `maagad` | `InputMaybe<Scalars['ID']['input']>` |
| `maap` | `InputMaybe<Scalars['ID']['input']>` |
| `mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `match_suggestions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `nego_mashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pmash` | `InputMaybe<Scalars['ID']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson_proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `recurring` | `InputMaybe<Scalars['Boolean']['input']>` |
| `rikmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `source` | `InputMaybe<Enum_Openmashaabim_Source>` |
| `splited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `spnot` | `InputMaybe<Scalars['String']['input']>` |
| `sps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sqadualedf` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stipend_program` | `InputMaybe<Scalars['ID']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### OpenMissionInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `archiveEffectiveFrom` | `InputMaybe<Scalars['DateTime']['input']>` |
| `archive_decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `asks` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `backfill` | `InputMaybe<Scalars['JSON']['input']>` |
| `baseRate` | `InputMaybe<Scalars['Float']['input']>` |
| `dates` | `InputMaybe<Scalars['DateTime']['input']>` |
| `declined` | `InputMaybe<Scalars['ID']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `dormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `extractedKey` | `InputMaybe<Scalars['String']['input']>` |
| `hatzaas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hearotMeyuchadot` | `InputMaybe<Scalars['String']['input']>` |
| `howMeny` | `InputMaybe<Scalars['Long']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isRishon` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isglobal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iskvua` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isshift` | `InputMaybe<Scalars['Boolean']['input']>` |
| `lifecycle` | `InputMaybe<Enum_Openmission_Lifecycle>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `maagad` | `InputMaybe<Scalars['ID']['input']>` |
| `match_suggestions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mission` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `noofhours` | `InputMaybe<Scalars['Float']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendm` | `InputMaybe<Scalars['ID']['input']>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `privatlinks` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publicklinks` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `rishon` | `InputMaybe<Scalars['ID']['input']>` |
| `rishonves` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `skills` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `source` | `InputMaybe<Enum_Openmission_Source>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stipendCostShare` | `InputMaybe<Scalars['Float']['input']>` |
| `stipendFunder` | `InputMaybe<Scalars['ID']['input']>` |
| `stipendMode` | `InputMaybe<Enum_Openmission_Stipendmode>` |
| `stipendRate` | `InputMaybe<Scalars['Float']['input']>` |
| `stipend_pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `usersNotRelevant` | `InputMaybe<Scalars['ID']['input']>` |
| `vallues` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `work_ways` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### OpportunityInput
| Field | Type |
|-------|------|
| `agentName` | `InputMaybe<Scalars['String']['input']>` |
| `budgetMax` | `InputMaybe<Scalars['Float']['input']>` |
| `budgetMin` | `InputMaybe<Scalars['Float']['input']>` |
| `canonicalUrl` | `InputMaybe<Scalars['String']['input']>` |
| `compensation` | `InputMaybe<Enum_Opportunity_Compensation>` |
| `contactPolicy` | `InputMaybe<Enum_Opportunity_Contactpolicy>` |
| `contentHash` | `InputMaybe<Scalars['String']['input']>` |
| `contentKey` | `InputMaybe<Scalars['String']['input']>` |
| `convertedTo` | `InputMaybe<Scalars['JSON']['input']>` |
| `currency` | `InputMaybe<Scalars['String']['input']>` |
| `expiresAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `feedback` | `InputMaybe<Enum_Opportunity_Feedback>` |
| `feedbackAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `fitAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `fitReasons` | `InputMaybe<Scalars['JSON']['input']>` |
| `fitScore` | `InputMaybe<Scalars['Int']['input']>` |
| `importedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `kind` | `InputMaybe<Enum_Opportunity_Kind>` |
| `locationText` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `reasonLang` | `InputMaybe<Scalars['String']['input']>` |
| `reasonText` | `InputMaybe<Scalars['String']['input']>` |
| `remote` | `InputMaybe<Scalars['Boolean']['input']>` |
| `seenAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `skillWords` | `InputMaybe<Scalars['JSON']['input']>` |
| `source` | `InputMaybe<Enum_Opportunity_Source>` |
| `sourceName` | `InputMaybe<Scalars['String']['input']>` |
| `sourceRef` | `InputMaybe<Scalars['String']['input']>` |
| `sourceUrl` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Opportunity_Status>` |
| `summary` | `InputMaybe<Scalars['String']['input']>` |
| `title` | `InputMaybe<Scalars['String']['input']>` |
| `trust` | `InputMaybe<Enum_Opportunity_Trust>` |
| `urlKey` | `InputMaybe<Scalars['String']['input']>` |
| `visibility` | `InputMaybe<Enum_Opportunity_Visibility>` |

### OrderInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `buyerEmail` | `InputMaybe<Scalars['String']['input']>` |
| `buyerName` | `InputMaybe<Scalars['String']['input']>` |
| `buyerPhone` | `InputMaybe<Scalars['String']['input']>` |
| `buyer_user` | `InputMaybe<Scalars['ID']['input']>` |
| `currencyCode` | `InputMaybe<Scalars['String']['input']>` |
| `customerRef` | `InputMaybe<Scalars['String']['input']>` |
| `deliveryAddress` | `InputMaybe<Scalars['JSON']['input']>` |
| `deliveryPreference` | `InputMaybe<Enum_Order_Deliverypreference>` |
| `displayNumber` | `InputMaybe<Scalars['String']['input']>` |
| `expiresAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `externalId` | `InputMaybe<Scalars['String']['input']>` |
| `fulfilledAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `fulfillmentPending` | `InputMaybe<Scalars['Boolean']['input']>` |
| `holder` | `InputMaybe<Scalars['ID']['input']>` |
| `leads` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `lines` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `locale` | `InputMaybe<Scalars['String']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `oversold` | `InputMaybe<Scalars['Boolean']['input']>` |
| `paidAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `paymentMethod` | `InputMaybe<Scalars['String']['input']>` |
| `paymentRef` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publicTokenHash` | `InputMaybe<Scalars['String']['input']>` |
| `ref` | `InputMaybe<Scalars['String']['input']>` |
| `requestedDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirutpends` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `shippedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `shipping` | `InputMaybe<Scalars['JSON']['input']>` |
| `source` | `InputMaybe<Enum_Order_Source>` |
| `status` | `InputMaybe<Enum_Order_Status>` |
| `stockMoves` | `InputMaybe<Scalars['JSON']['input']>` |
| `total` | `InputMaybe<Scalars['Float']['input']>` |

### OrderLineInput
| Field | Type |
|-------|------|
| `currencyCode` | `InputMaybe<Scalars['String']['input']>` |
| `discount` | `InputMaybe<Scalars['Float']['input']>` |
| `imageUrlSnapshot` | `InputMaybe<Scalars['String']['input']>` |
| `lineTotal` | `InputMaybe<Scalars['Float']['input']>` |
| `listPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `nameSnapshot` | `InputMaybe<Scalars['String']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `optionLabelSnapshot` | `InputMaybe<Scalars['String']['input']>` |
| `order` | `InputMaybe<Scalars['ID']['input']>` |
| `position` | `InputMaybe<Scalars['Int']['input']>` |
| `promotion` | `InputMaybe<Scalars['ID']['input']>` |
| `quantity` | `InputMaybe<Scalars['Float']['input']>` |
| `skuSnapshot` | `InputMaybe<Scalars['String']['input']>` |
| `unitPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `variant` | `InputMaybe<Scalars['ID']['input']>` |

### OutreachInput
| Field | Type |
|-------|------|
| `from` | `InputMaybe<Scalars['ID']['input']>` |
| `inviteResult` | `InputMaybe<Scalars['String']['input']>` |
| `kind` | `InputMaybe<Enum_Outreach_Kind>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `noteByAi` | `InputMaybe<Scalars['Boolean']['input']>` |
| `openMashaabimIds` | `InputMaybe<Scalars['JSON']['input']>` |
| `openMissionIds` | `InputMaybe<Scalars['JSON']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `respondedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sentAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Outreach_Status>` |
| `to` | `InputMaybe<Scalars['ID']['input']>` |

### PartofInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `asks` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `default` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finiapruvals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `maaps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot_recipe_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut_fulfillments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### PendmInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `baseRate` | `InputMaybe<Scalars['Float']['input']>` |
| `dates` | `InputMaybe<Scalars['DateTime']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `diun` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `dormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hearotMeyuchadot` | `InputMaybe<Scalars['String']['input']>` |
| `howMeny` | `InputMaybe<Scalars['Long']['input']>` |
| `isLast` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isglobal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iskvua` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isshift` | `InputMaybe<Scalars['Boolean']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `matanot_recipe_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mission` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `nego` | `InputMaybe<Array<InputMaybe<ComponentNewNegoInput>>>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `noofhours` | `InputMaybe<Scalars['Float']['input']>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendingInvites` | `InputMaybe<Scalars['JSON']['input']>` |
| `perhour` | `InputMaybe<Scalars['Float']['input']>` |
| `privatlinks` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publicklinks` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `rishon` | `InputMaybe<Scalars['ID']['input']>` |
| `rishonves` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `skills` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stipendCostShare` | `InputMaybe<Scalars['Float']['input']>` |
| `stipendFunder` | `InputMaybe<Scalars['ID']['input']>` |
| `stipendMode` | `InputMaybe<Enum_Pendm_Stipendmode>` |
| `stipendRate` | `InputMaybe<Scalars['Float']['input']>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `users` | `InputMaybe<Array<InputMaybe<ComponentProjectsPendmnegoInput>>>` |
| `vallues` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `work_ways` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### PgishaInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `available` | `InputMaybe<Scalars['Boolean']['input']>` |
| `desc` | `InputMaybe<Scalars['String']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `guests` | `InputMaybe<Scalars['JSON']['input']>` |
| `isLive` | `InputMaybe<Scalars['Boolean']['input']>` |
| `meeting` | `InputMaybe<Array<InputMaybe<ComponentNewMeetingInput>>>` |
| `meetingStartedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `pendingStart` | `InputMaybe<Scalars['Boolean']['input']>` |
| `pgishauserpends` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pgishausers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `set` | `InputMaybe<Scalars['Boolean']['input']>` |
| `startRequestedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `startRequestedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `startedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `videoLink` | `InputMaybe<Scalars['String']['input']>` |

### PgishauserInput
| Field | Type |
|-------|------|
| `available` | `InputMaybe<Scalars['Boolean']['input']>` |
| `availableUntil` | `InputMaybe<Scalars['DateTime']['input']>` |
| `pgishas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `readyForStart` | `InputMaybe<Scalars['Boolean']['input']>` |
| `uid` | `InputMaybe<Scalars['String']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### PgishauserpendInput
| Field | Type |
|-------|------|
| `approved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `pgisha` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### PledgeInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<Scalars['Float']['input']>` |
| `donors` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `expiry` | `InputMaybe<Scalars['DateTime']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Pledge_Status>` |

### PluginInput
| Field | Type |
|-------|------|
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `door` | `InputMaybe<Scalars['String']['input']>` |
| `icon` | `InputMaybe<Scalars['String']['input']>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `page` | `InputMaybe<Scalars['String']['input']>` |
| `registeredBy` | `InputMaybe<Scalars['ID']['input']>` |
| `source` | `InputMaybe<Scalars['String']['input']>` |
| `state` | `InputMaybe<Enum_Plugin_State>` |
| `stateChangedAt` | `InputMaybe<Scalars['DateTime']['input']>` |

### PluginInstallInput
| Field | Type |
|-------|------|
| `changedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `grantedScopes` | `InputMaybe<Scalars['JSON']['input']>` |
| `installedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `manifest` | `InputMaybe<Scalars['JSON']['input']>` |
| `pluginKey` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `settings` | `InputMaybe<Scalars['JSON']['input']>` |
| `state` | `InputMaybe<Enum_Plugininstall_State>` |

### PluginRecordInput
| Field | Type |
|-------|------|
| `data` | `InputMaybe<Scalars['JSON']['input']>` |
| `kind` | `InputMaybe<Scalars['String']['input']>` |
| `pluginKey` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `recordId` | `InputMaybe<Scalars['String']['input']>` |
| `updatedByUser` | `InputMaybe<Scalars['ID']['input']>` |

### PmashInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `as_project` | `InputMaybe<Scalars['ID']['input']>` |
| `askm` | `InputMaybe<Scalars['ID']['input']>` |
| `backfill` | `InputMaybe<Scalars['JSON']['input']>` |
| `cycleSize` | `InputMaybe<Scalars['Int']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `diun` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `dormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `easy` | `InputMaybe<Scalars['Float']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hm` | `InputMaybe<Scalars['Float']['input']>` |
| `isMaap` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isSelfProposal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kindOf` | `InputMaybe<Enum_Pmash_Kindof>` |
| `linkto` | `InputMaybe<Scalars['String']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `maap` | `InputMaybe<Scalars['ID']['input']>` |
| `mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `mashabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot_recipe_resources` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `nego_mashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negom` | `InputMaybe<Array<InputMaybe<ComponentNewNegomInput>>>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `partofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendingInvites` | `InputMaybe<Scalars['JSON']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `recurring` | `InputMaybe<Scalars['Boolean']['input']>` |
| `selfProposalUser` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut_fulfillments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `spnot` | `InputMaybe<Scalars['String']['input']>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sqadualedf` | `InputMaybe<Scalars['DateTime']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `users` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### PositionInput
| Field | Type |
|-------|------|
| `aiMeta` | `InputMaybe<Scalars['JSON']['input']>` |
| `arguments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `author` | `InputMaybe<Scalars['ID']['input']>` |
| `authorEmail` | `InputMaybe<Scalars['String']['input']>` |
| `authorExternalId` | `InputMaybe<Scalars['String']['input']>` |
| `authorType` | `InputMaybe<Enum_Position_Authortype>` |
| `clauses` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `heading` | `InputMaybe<Scalars['String']['input']>` |
| `intensity` | `InputMaybe<Scalars['Int']['input']>` |
| `isAnchor` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kind` | `InputMaybe<Enum_Position_Kind>` |
| `location` | `InputMaybe<Scalars['Float']['input']>` |
| `negotiation` | `InputMaybe<Scalars['ID']['input']>` |
| `order` | `InputMaybe<Scalars['Int']['input']>` |
| `pole` | `InputMaybe<Enum_Position_Pole>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `relativePlacement` | `InputMaybe<Scalars['JSON']['input']>` |
| `selfPlacement` | `InputMaybe<Scalars['Int']['input']>` |
| `tags` | `InputMaybe<Scalars['JSON']['input']>` |
| `voters` | `InputMaybe<Scalars['JSON']['input']>` |
| `votes` | `InputMaybe<Scalars['Int']['input']>` |

### PricePointInput
| Field | Type |
|-------|------|
| `from` | `InputMaybe<Scalars['DateTime']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `promotion` | `InputMaybe<Scalars['ID']['input']>` |
| `source` | `InputMaybe<Enum_Pricepoint_Source>` |
| `to` | `InputMaybe<Scalars['DateTime']['input']>` |
| `variant` | `InputMaybe<Scalars['ID']['input']>` |

### ProductOptionInput
| Field | Type |
|-------|------|
| `active` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `position` | `InputMaybe<Scalars['Int']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `values` | `InputMaybe<Array<InputMaybe<ComponentShopOptionValueInput>>>` |

### ProductVariantInput
| Field | Type |
|-------|------|
| `active` | `InputMaybe<Scalars['Boolean']['input']>` |
| `axisKey` | `InputMaybe<Scalars['String']['input']>` |
| `barcode` | `InputMaybe<Scalars['String']['input']>` |
| `compareAtPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `externalKey` | `InputMaybe<Scalars['String']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot_recipe_resources` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `optionValues` | `InputMaybe<Scalars['JSON']['input']>` |
| `pics` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `position` | `InputMaybe<Scalars['Int']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `quant` | `InputMaybe<Scalars['Float']['input']>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sku` | `InputMaybe<Scalars['String']['input']>` |
| `unlimited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `weightGrams` | `InputMaybe<Scalars['Int']['input']>` |

### ProjectInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `addHoursManualy` | `InputMaybe<Scalars['Boolean']['input']>` |
| `api_keys` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askms_as` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `asks` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askwants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `assistant_sessions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `city` | `InputMaybe<Scalars['String']['input']>` |
| `codeLicense` | `InputMaybe<Enum_Project_Codelicense>` |
| `codeLicenseOpenYears` | `InputMaybe<Scalars['Int']['input']>` |
| `codeLicenseSince` | `InputMaybe<Scalars['DateTime']['input']>` |
| `countries` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `coverOpening` | `InputMaybe<Scalars['JSON']['input']>` |
| `currencyCode` | `InputMaybe<Scalars['String']['input']>` |
| `deals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `deffinitions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `descripFor` | `InputMaybe<Scalars['String']['input']>` |
| `discordlink` | `InputMaybe<Scalars['String']['input']>` |
| `dormancyDays` | `InputMaybe<Scalars['Int']['input']>` |
| `drivelink` | `InputMaybe<Scalars['String']['input']>` |
| `fblink` | `InputMaybe<Scalars['String']['input']>` |
| `finiapruvals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `finnishedM72HForDecline` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finnishedMAllApruve` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finnished_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `formerSlugs` | `InputMaybe<Scalars['String']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `githublink` | `InputMaybe<Scalars['String']['input']>` |
| `haamadapruvs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `haamadas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `halukas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `halukas_recive` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `isMachzikim` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isMachzikimPublik` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isOt` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isPlatform` | `InputMaybe<Scalars['Boolean']['input']>` |
| `joinPolicy` | `InputMaybe<Enum_Project_Joinpolicy>` |
| `leadSettings` | `InputMaybe<Scalars['JSON']['input']>` |
| `leads` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `linkToWebsite` | `InputMaybe<Scalars['String']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `look` | `InputMaybe<Scalars['JSON']['input']>` |
| `maaps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `machshirs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashabetahaliches_owned` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanotofs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `nameKind` | `InputMaybe<Enum_Project_Namekind>` |
| `newMeMissionOuto72ho` | `InputMaybe<Scalars['Boolean']['input']>` |
| `newOpenMissionAllApruve` | `InputMaybe<Scalars['Boolean']['input']>` |
| `newOpenMotoAfter72hoursWithnono` | `InputMaybe<Scalars['Boolean']['input']>` |
| `newmeOpenAllapruve` | `InputMaybe<Scalars['Boolean']['input']>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `opportunities` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `outreaches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pics` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pmashes_as` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `profilePic` | `InputMaybe<Scalars['ID']['input']>` |
| `projectName` | `InputMaybe<Scalars['String']['input']>` |
| `project_plan_boards` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project_repos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `promoPolicy` | `InputMaybe<Scalars['JSON']['input']>` |
| `promotions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publicDescription` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratsons_offered` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `resource_bookings` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `restime` | `InputMaybe<Enum_Project_Restime>` |
| `rikma_events` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `rikmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `rikmashes_owned` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sales_source` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirutpends` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheiruts_sourced` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `shiftCloseOffsetHours` | `InputMaybe<Scalars['Int']['input']>` |
| `shiftCycleDays` | `InputMaybe<Scalars['Int']['input']>` |
| `shiftDraftWindowHours` | `InputMaybe<Scalars['Int']['input']>` |
| `shift_plans` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `shipping` | `InputMaybe<Scalars['JSON']['input']>` |
| `site_share_contributions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `slug` | `InputMaybe<Scalars['String']['input']>` |
| `space_docs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `spirit` | `InputMaybe<Enum_Project_Spirit>` |
| `splitRule` | `InputMaybe<Scalars['JSON']['input']>` |
| `sps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stakes_held` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stakes_hosted` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipendDefaultCostShare` | `InputMaybe<Scalars['Float']['input']>` |
| `stipendDefaultRate` | `InputMaybe<Scalars['Float']['input']>` |
| `stipendPolicy` | `InputMaybe<Enum_Project_Stipendpolicy>` |
| `stipend_payments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_programs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `supportPage` | `InputMaybe<Enum_Project_Supportpage>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `timeToP` | `InputMaybe<Enum_Project_Timetop>` |
| `timerOnlyTOrAlsoManuallyF` | `InputMaybe<Scalars['Boolean']['input']>` |
| `timers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `tosplits` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `totalinyearone` | `InputMaybe<Scalars['Float']['input']>` |
| `totalinyearsec` | `InputMaybe<Scalars['Float']['input']>` |
| `totalmaxyearone` | `InputMaybe<Scalars['Float']['input']>` |
| `totalmaxyearsec` | `InputMaybe<Scalars['Float']['input']>` |
| `totalminyearone` | `InputMaybe<Scalars['Float']['input']>` |
| `totalminyearsec` | `InputMaybe<Scalars['Float']['input']>` |
| `twiterlink` | `InputMaybe<Scalars['String']['input']>` |
| `user_1s` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `usersOfP` | `InputMaybe<Array<InputMaybe<ComponentProjectsUsersOfInput>>>` |
| `vallues` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `watsapplink` | `InputMaybe<Scalars['String']['input']>` |
| `welcom_tops` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `work_ways` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `zohars` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### ProjectPlanBoardInput
| Field | Type |
|-------|------|
| `ai_meta` | `InputMaybe<Scalars['JSON']['input']>` |
| `creator` | `InputMaybe<Scalars['ID']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `expandedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `items` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `order` | `InputMaybe<Scalars['Int']['input']>` |
| `origin` | `InputMaybe<Enum_Projectplanboard_Origin>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `rationale` | `InputMaybe<Scalars['String']['input']>` |
| `revisionNote` | `InputMaybe<Scalars['String']['input']>` |
| `sourceText` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Projectplanboard_Status>` |
| `title` | `InputMaybe<Scalars['String']['input']>` |

### ProjectPlanItemInput
| Field | Type |
|-------|------|
| `board` | `InputMaybe<Scalars['ID']['input']>` |
| `createdRef` | `InputMaybe<Scalars['JSON']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `existingRef` | `InputMaybe<Scalars['JSON']['input']>` |
| `imp` | `InputMaybe<Enum_Projectplanitem_Imp>` |
| `kind` | `InputMaybe<Enum_Projectplanitem_Kind>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `order` | `InputMaybe<Scalars['Int']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `spec` | `InputMaybe<Scalars['JSON']['input']>` |
| `status` | `InputMaybe<Enum_Projectplanitem_Status>` |

### ProjectRepoInput
| Field | Type |
|-------|------|
| `connectedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `defaultBranch` | `InputMaybe<Scalars['String']['input']>` |
| `installationId` | `InputMaybe<Scalars['String']['input']>` |
| `isPrivate` | `InputMaybe<Scalars['Boolean']['input']>` |
| `license` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `owner` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `provider` | `InputMaybe<Enum_Projectrepo_Provider>` |
| `repoId` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Projectrepo_Status>` |

### PromotionInput
| Field | Type |
|-------|------|
| `capOrders` | `InputMaybe<Scalars['Int']['input']>` |
| `capUnits` | `InputMaybe<Scalars['Int']['input']>` |
| `code` | `InputMaybe<Scalars['String']['input']>` |
| `currencyCode` | `InputMaybe<Scalars['String']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `endedReason` | `InputMaybe<Enum_Promotion_Endedreason>` |
| `endsAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `kind` | `InputMaybe<Enum_Promotion_Kind>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `order_lines` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pausedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `pausedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `perOrderMax` | `InputMaybe<Scalars['Int']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `rule` | `InputMaybe<Scalars['JSON']['input']>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `scope` | `InputMaybe<Scalars['JSON']['input']>` |
| `startsAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `stats` | `InputMaybe<Scalars['JSON']['input']>` |
| `status` | `InputMaybe<Enum_Promotion_Status>` |
| `usedOrders` | `InputMaybe<Scalars['Int']['input']>` |
| `usedUnits` | `InputMaybe<Scalars['Float']['input']>` |

### ProviderProfileInput
| Field | Type |
|-------|------|
| `ai_meta` | `InputMaybe<Scalars['JSON']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `avg_rating` | `InputMaybe<Scalars['Float']['input']>` |
| `bio_raw` | `InputMaybe<Scalars['String']['input']>` |
| `display_name` | `InputMaybe<Scalars['String']['input']>` |
| `lat` | `InputMaybe<Scalars['Float']['input']>` |
| `lng` | `InputMaybe<Scalars['Float']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `owner_id` | `InputMaybe<Scalars['String']['input']>` |
| `owner_type` | `InputMaybe<Enum_Providerprofile_Owner_Type>` |
| `pinecone_id` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `radius_km` | `InputMaybe<Scalars['Int']['input']>` |

### RatsonInput
| Field | Type |
|-------|------|
| `access_mode` | `InputMaybe<Enum_Ratson_Access_Mode>` |
| `age_group` | `InputMaybe<Scalars['String']['input']>` |
| `aggregation_opt_out` | `InputMaybe<Scalars['Boolean']['input']>` |
| `ai_meta` | `InputMaybe<Scalars['JSON']['input']>` |
| `allowJoin` | `InputMaybe<Scalars['Boolean']['input']>` |
| `assistant_sessions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `bounti` | `InputMaybe<Scalars['Boolean']['input']>` |
| `categories` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `chat_forum` | `InputMaybe<Scalars['ID']['input']>` |
| `claimed_at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `consensusRule` | `InputMaybe<Enum_Ratson_Consensusrule>` |
| `derivedComplexMatanot` | `InputMaybe<Scalars['ID']['input']>` |
| `desc` | `InputMaybe<Scalars['String']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `extracted_missions` | `InputMaybe<Array<InputMaybe<ComponentNewExtractedMissionsInput>>>` |
| `extracted_resources` | `InputMaybe<Array<InputMaybe<ComponentNewExtractedResourcesInput>>>` |
| `finnishDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `frequency` | `InputMaybe<Scalars['String']['input']>` |
| `fulfilled` | `InputMaybe<Scalars['Boolean']['input']>` |
| `fulfillment_score` | `InputMaybe<Scalars['Float']['input']>` |
| `guestView` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isOnline` | `InputMaybe<Scalars['Boolean']['input']>` |
| `joinDeadline` | `InputMaybe<Scalars['DateTime']['input']>` |
| `joinKind` | `InputMaybe<Enum_Ratson_Joinkind>` |
| `language` | `InputMaybe<Scalars['String']['input']>` |
| `last_matched_at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `lat` | `InputMaybe<Scalars['Float']['input']>` |
| `link` | `InputMaybe<Scalars['String']['input']>` |
| `lng` | `InputMaybe<Scalars['Float']['input']>` |
| `location` | `InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>` |
| `location_hint` | `InputMaybe<Scalars['String']['input']>` |
| `lockedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `logo` | `InputMaybe<Scalars['ID']['input']>` |
| `longDes` | `InputMaybe<Scalars['String']['input']>` |
| `maagad` | `InputMaybe<Scalars['ID']['input']>` |
| `mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanots_offered` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `maxJoiners` | `InputMaybe<Scalars['Int']['input']>` |
| `minJoiners` | `InputMaybe<Scalars['Int']['input']>` |
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `offer_email_lock` | `InputMaybe<Scalars['String']['input']>` |
| `offer_expires_at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `offer_link_at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `offer_recipient_hint` | `InputMaybe<Scalars['String']['input']>` |
| `offered_by` | `InputMaybe<Scalars['ID']['input']>` |
| `offered_by_project` | `InputMaybe<Scalars['ID']['input']>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `partialConsensusFallback` | `InputMaybe<Enum_Ratson_Partialconsensusfallback>` |
| `pics` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pinecone_id` | `InputMaybe<Scalars['String']['input']>` |
| `pricingTrack` | `InputMaybe<Enum_Ratson_Pricingtrack>` |
| `process` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `radius` | `InputMaybe<Scalars['Long']['input']>` |
| `ratson_match_jobs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratson_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratson_shares` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `restime` | `InputMaybe<Enum_Ratson_Restime>` |
| `share_status` | `InputMaybe<Enum_Ratson_Share_Status>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `startDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status_ratson` | `InputMaybe<Enum_Ratson_Status_Ratson>` |
| `sub_category` | `InputMaybe<Scalars['String']['input']>` |
| `terms_digest` | `InputMaybe<Scalars['String']['input']>` |
| `totalbounti` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `vallues` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `willingnessModel` | `InputMaybe<Enum_Ratson_Willingnessmodel>` |

### RatsonMatchJobInput
| Field | Type |
|-------|------|
| `error` | `InputMaybe<Scalars['String']['input']>` |
| `finished_at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `mode` | `InputMaybe<Enum_Ratsonmatchjob_Mode>` |
| `proposals_created` | `InputMaybe<Scalars['Int']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `started_at` | `InputMaybe<Scalars['DateTime']['input']>` |

### RatsonProposalInput
| Field | Type |
|-------|------|
| `auto_generated` | `InputMaybe<Scalars['Boolean']['input']>` |
| `covered_missions` | `InputMaybe<Array<InputMaybe<ComponentNewCoveredMissionsInput>>>` |
| `covered_resources` | `InputMaybe<Array<InputMaybe<ComponentNewCoveredResourcesInput>>>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `final_breakdown` | `InputMaybe<Scalars['JSON']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `hidden_by_wisher` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kind` | `InputMaybe<Enum_Ratsonproposal_Kind>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `match_score` | `InputMaybe<Scalars['Float']['input']>` |
| `negos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `pricingTrack` | `InputMaybe<Enum_Ratsonproposal_Pricingtrack>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposer_users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson_willingness_entry` | `InputMaybe<Array<InputMaybe<ComponentNewWillingnessEntriesInput>>>` |
| `sheirutpends` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `status_proposal` | `InputMaybe<Enum_Ratsonproposal_Status_Proposal>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `tosplits` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `total_price` | `InputMaybe<Scalars['Float']['input']>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### RatsonShareInput
| Field | Type |
|-------|------|
| `halukas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `joinedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `leftAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `maxContribution` | `InputMaybe<Scalars['Float']['input']>` |
| `notificationsOn` | `InputMaybe<Scalars['Boolean']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `role` | `InputMaybe<Enum_Ratsonshare_Role>` |
| `signedVersion` | `InputMaybe<Scalars['String']['input']>` |
| `status_share` | `InputMaybe<Enum_Ratsonshare_Status_Share>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ResourceBookingInput
| Field | Type |
|-------|------|
| `cancelReason` | `InputMaybe<Enum_Resourcebooking_Cancelreason>` |
| `consumer_user` | `InputMaybe<Scalars['ID']['input']>` |
| `end` | `InputMaybe<Scalars['DateTime']['input']>` |
| `holdExpiresAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `maap` | `InputMaybe<Scalars['ID']['input']>` |
| `mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `owner` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `quantity` | `InputMaybe<Scalars['Float']['input']>` |
| `rikmash` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `source` | `InputMaybe<Enum_Resourcebooking_Source>` |
| `sp` | `InputMaybe<Scalars['ID']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Resourcebooking_Status>` |

### RichtextInput
| Field | Type |
|-------|------|
| `bg` | `InputMaybe<Scalars['String']['input']>` |
| `desc` | `InputMaybe<Scalars['JSON']['input']>` |

### RikmaEventInput
| Field | Type |
|-------|------|
| `afterUrl` | `InputMaybe<Scalars['String']['input']>` |
| `agenda` | `InputMaybe<Array<InputMaybe<ComponentEventsAgendaItemInput>>>` |
| `audience` | `InputMaybe<Scalars['String']['input']>` |
| `consentText` | `InputMaybe<Scalars['String']['input']>` |
| `cover` | `InputMaybe<Scalars['ID']['input']>` |
| `createdByUser` | `InputMaybe<Scalars['ID']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `faq` | `InputMaybe<Array<InputMaybe<ComponentEventsFaqItemInput>>>` |
| `form` | `InputMaybe<Scalars['JSON']['input']>` |
| `hosts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `kind` | `InputMaybe<Enum_Rikmaevent_Kind>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `lifecycle` | `InputMaybe<Enum_Rikmaevent_Lifecycle>` |
| `outcomes` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedOn` | `InputMaybe<Scalars['DateTime']['input']>` |
| `registrations` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sessions` | `InputMaybe<Array<InputMaybe<ComponentEventsSessionInput>>>` |
| `slug` | `InputMaybe<Scalars['String']['input']>` |
| `status` | `InputMaybe<Enum_Rikmaevent_Status>` |
| `tagline` | `InputMaybe<Scalars['String']['input']>` |
| `title` | `InputMaybe<Scalars['String']['input']>` |

### RikmaStakeInput
| Field | Type |
|-------|------|
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `endedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `host` | `InputMaybe<Scalars['ID']['input']>` |
| `partner` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `startedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Rikmastake_Status>` |

### RikmashInput
| Field | Type |
|-------|------|
| `agprice` | `InputMaybe<Scalars['Float']['input']>` |
| `cyclesCount` | `InputMaybe<Scalars['Int']['input']>` |
| `deliveries` | `InputMaybe<Array<InputMaybe<ComponentProjectsDeliveriesInput>>>` |
| `firstDeliveryAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `haamadas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hm` | `InputMaybe<Scalars['Float']['input']>` |
| `isMust` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isYesod` | `InputMaybe<Scalars['Boolean']['input']>` |
| `kindOf` | `InputMaybe<Enum_Rikmash_Kindof>` |
| `lastDeliveryAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `maaps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `owner_project` | `InputMaybe<Scalars['ID']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quantityDelivered` | `InputMaybe<Scalars['Float']['input']>` |
| `sp` | `InputMaybe<Scalars['ID']['input']>` |
| `spnot` | `InputMaybe<Scalars['String']['input']>` |
| `sqadualed` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sqadualef` | `InputMaybe<Scalars['DateTime']['input']>` |
| `summary` | `InputMaybe<Scalars['String']['input']>` |
| `total` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### RosterPeriodInput
| Field | Type |
|-------|------|
| `assignments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `closedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `closesAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `draftedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `end` | `InputMaybe<Scalars['DateTime']['input']>` |
| `holes` | `InputMaybe<Scalars['Int']['input']>` |
| `periodKey` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `quotaSnapshot` | `InputMaybe<Scalars['JSON']['input']>` |
| `seed` | `InputMaybe<Scalars['String']['input']>` |
| `shift_plan` | `InputMaybe<Scalars['ID']['input']>` |
| `shifts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `state` | `InputMaybe<Enum_Rosterperiod_State>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |

### SaleInput
| Field | Type |
|-------|------|
| `confirmedBy` | `InputMaybe<Enum_Sale_Confirmedby>` |
| `customer` | `InputMaybe<Scalars['ID']['input']>` |
| `customerAmount` | `InputMaybe<Scalars['Float']['input']>` |
| `customerRef` | `InputMaybe<Scalars['String']['input']>` |
| `customerReportedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `cycleEnd` | `InputMaybe<Scalars['DateTime']['input']>` |
| `cycleStart` | `InputMaybe<Scalars['DateTime']['input']>` |
| `date` | `InputMaybe<Scalars['DateTime']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `externalId` | `InputMaybe<Scalars['String']['input']>` |
| `finishDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `holderDecidedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `holderStatus` | `InputMaybe<Enum_Sale_Holderstatus>` |
| `in` | `InputMaybe<Scalars['Float']['input']>` |
| `isDonation` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isMonterActive` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isSiteShareIncome` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isStakeIncome` | `InputMaybe<Scalars['Boolean']['input']>` |
| `listPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `monters` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `order` | `InputMaybe<Scalars['ID']['input']>` |
| `pending` | `InputMaybe<Scalars['Boolean']['input']>` |
| `product_variant` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `promotion` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `receivedConfirmedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `recurring` | `InputMaybe<Scalars['Boolean']['input']>` |
| `recurringSales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `recurringSource` | `InputMaybe<Scalars['ID']['input']>` |
| `reporter` | `InputMaybe<Scalars['ID']['input']>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `source` | `InputMaybe<Enum_Sale_Source>` |
| `source_project` | `InputMaybe<Scalars['ID']['input']>` |
| `splited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `startDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `tosplits` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `unit` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### SealedEnvelopeInput
| Field | Type |
|-------|------|
| `envelopeId` | `InputMaybe<Scalars['String']['input']>` |
| `payload` | `InputMaybe<Scalars['JSON']['input']>` |
| `spaceId` | `InputMaybe<Scalars['String']['input']>` |
| `ts` | `InputMaybe<Scalars['Long']['input']>` |

### SeederInput
| Field | Type |
|-------|------|
| `finnish` | `InputMaybe<Scalars['DateTime']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |

### SheirutFulfillmentInput
| Field | Type |
|-------|------|
| `agreedPrice` | `InputMaybe<Scalars['Float']['input']>` |
| `atCostEntries` | `InputMaybe<Array<InputMaybe<ComponentProjectsAtCostEntryInput>>>` |
| `cmdm` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMashabetahalichDeliverie...` |
| `consumedMissionHours` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedMissionHoursInput>>>` |
| `consumedOpenMU` | `InputMaybe<Array<InputMaybe<ComponentProjectsConsumedOpenMuInput>>>` |
| `createdMaaps` | `InputMaybe<Scalars['ID']['input']>` |
| `createdMissions` | `InputMaybe<Scalars['ID']['input']>` |
| `createdPmashes` | `InputMaybe<Scalars['ID']['input']>` |
| `maagad_offer` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `participants` | `InputMaybe<Scalars['Int']['input']>` |
| `process` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quantity` | `InputMaybe<Scalars['Float']['input']>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `status_process` | `InputMaybe<Enum_Sheirutfulfillment_Status_Process>` |

### SheirutInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `askwants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `categories` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `equaliSplited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finnishDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `forums` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `halukas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `iCanGetMonay` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `iGotIt` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iGotMoney` | `InputMaybe<Array<InputMaybe<ComponentProjectsIGotMoneyInput>>>` |
| `iTransferMoney` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iTransferedTo` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `isApruved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isItOnlyOneInProject` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isSiteShareIncome` | `InputMaybe<Scalars['Boolean']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `moneyTransfered` | `InputMaybe<Scalars['Boolean']['input']>` |
| `monters` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `oneTime` | `InputMaybe<Scalars['Boolean']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `pricingTrack` | `InputMaybe<Enum_Sheirut_Pricingtrack>` |
| `productExepted` | `InputMaybe<Scalars['Boolean']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `quant` | `InputMaybe<Scalars['Float']['input']>` |
| `receipt_decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirut_fulfillments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirutpend` | `InputMaybe<Scalars['ID']['input']>` |
| `site_share_contributions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `source_project` | `InputMaybe<Scalars['ID']['input']>` |
| `source_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `source_tosplit` | `InputMaybe<Scalars['ID']['input']>` |
| `startDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `total` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `wants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `weFinnish` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### SheirutnegoInput
| Field | Type |
|-------|------|
| `finnishDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `isOriginal` | `InputMaybe<Scalars['Boolean']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `quant` | `InputMaybe<Scalars['Float']['input']>` |
| `sheirutpend` | `InputMaybe<Scalars['ID']['input']>` |
| `startDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### SheirutpendInput
| Field | Type |
|-------|------|
| `appruved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `buyerEmail` | `InputMaybe<Scalars['String']['input']>` |
| `buyerName` | `InputMaybe<Scalars['String']['input']>` |
| `buyerPhone` | `InputMaybe<Scalars['String']['input']>` |
| `conditional` | `InputMaybe<Scalars['Boolean']['input']>` |
| `departure_bom` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finnishDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `forum` | `InputMaybe<Scalars['ID']['input']>` |
| `maagad_offer` | `InputMaybe<Scalars['ID']['input']>` |
| `matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `order` | `InputMaybe<Scalars['ID']['input']>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `quant` | `InputMaybe<Scalars['Float']['input']>` |
| `ratson_proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirutnegos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `source` | `InputMaybe<Enum_Sheirutpend_Source>` |
| `startDate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `total` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |

### ShiftAssignmentInput
| Field | Type |
|-------|------|
| `coveredFor` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `rank` | `InputMaybe<Scalars['Int']['input']>` |
| `reason` | `InputMaybe<Scalars['String']['input']>` |
| `releaseReason` | `InputMaybe<Scalars['String']['input']>` |
| `releasedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `roster_period` | `InputMaybe<Scalars['ID']['input']>` |
| `shift` | `InputMaybe<Scalars['ID']['input']>` |
| `shift_plan` | `InputMaybe<Scalars['ID']['input']>` |
| `source` | `InputMaybe<Enum_Shiftassignment_Source>` |
| `state` | `InputMaybe<Enum_Shiftassignment_State>` |
| `timer` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ShiftAvailabilityInput
| Field | Type |
|-------|------|
| `declKey` | `InputMaybe<Scalars['String']['input']>` |
| `declaredAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `prefRank` | `InputMaybe<Scalars['Int']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `shift` | `InputMaybe<Scalars['ID']['input']>` |
| `shift_plan` | `InputMaybe<Scalars['ID']['input']>` |
| `stance` | `InputMaybe<Enum_Shiftavailability_Stance>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### ShiftInput
| Field | Type |
|-------|------|
| `assignments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `availabilities` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `end` | `InputMaybe<Scalars['DateTime']['input']>` |
| `need` | `InputMaybe<Scalars['Int']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `roster_period` | `InputMaybe<Scalars['ID']['input']>` |
| `shift_plan` | `InputMaybe<Scalars['ID']['input']>` |
| `slotKey` | `InputMaybe<Scalars['String']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `state` | `InputMaybe<Enum_Shift_State>` |
| `tafkidim` | `InputMaybe<Scalars['ID']['input']>` |

### ShiftPlanInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `balanceCache` | `InputMaybe<Scalars['JSON']['input']>` |
| `carryDecay` | `InputMaybe<Scalars['Float']['input']>` |
| `closeOffsetHours` | `InputMaybe<Scalars['Int']['input']>` |
| `cycleDays` | `InputMaybe<Scalars['Int']['input']>` |
| `declareOpenDays` | `InputMaybe<Scalars['Int']['input']>` |
| `draftWindowHours` | `InputMaybe<Scalars['Int']['input']>` |
| `fairness` | `InputMaybe<Enum_Shiftplan_Fairness>` |
| `horizonDays` | `InputMaybe<Scalars['Int']['input']>` |
| `lifecycle` | `InputMaybe<Enum_Shiftplan_Lifecycle>` |
| `maxBackups` | `InputMaybe<Scalars['Int']['input']>` |
| `minRestHours` | `InputMaybe<Scalars['Int']['input']>` |
| `mission` | `InputMaybe<Scalars['ID']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `pattern` | `InputMaybe<Scalars['JSON']['input']>` |
| `pendm` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `roster_periods` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `shifts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `status` | `InputMaybe<Enum_Shiftplan_Status>` |
| `timezone` | `InputMaybe<Scalars['String']['input']>` |

### SidurInput
| Field | Type |
|-------|------|
| `lemi` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |

### SiteReportInput
| Field | Type |
|-------|------|
| `context` | `InputMaybe<Scalars['JSON']['input']>` |
| `contextUntil` | `InputMaybe<Scalars['DateTime']['input']>` |
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `page` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Sitereport_Status>` |
| `type` | `InputMaybe<Enum_Sitereport_Type>` |
| `userEmail` | `InputMaybe<Scalars['String']['input']>` |
| `userId` | `InputMaybe<Scalars['String']['input']>` |
| `userName` | `InputMaybe<Scalars['String']['input']>` |

### SiteShareContributionInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<Scalars['Float']['input']>` |
| `basisAmount` | `InputMaybe<Scalars['Float']['input']>` |
| `des_status` | `InputMaybe<Enum_Sitesharecontribution_Des_Status>` |
| `direction` | `InputMaybe<Enum_Sitesharecontribution_Direction>` |
| `haluka` | `InputMaybe<Scalars['ID']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposedAmount` | `InputMaybe<Scalars['Float']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `reason` | `InputMaybe<Scalars['String']['input']>` |
| `recive_project` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `tosplit` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### SkillInput
| Field | Type |
|-------|------|
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `skillName` | `InputMaybe<Scalars['String']['input']>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### SolutionInput
| Field | Type |
|-------|------|
| `deas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |

### SpInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `askms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `availability` | `InputMaybe<Enum_Sp_Availability>` |
| `capacity` | `InputMaybe<Scalars['Int']['input']>` |
| `declinedm` | `InputMaybe<Scalars['ID']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `fdate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `granularity` | `InputMaybe<Enum_Sp_Granularity>` |
| `kindOf` | `InputMaybe<Enum_Sp_Kindof>` |
| `leadTimeHours` | `InputMaybe<Scalars['Int']['input']>` |
| `linkto` | `InputMaybe<Scalars['String']['input']>` |
| `location` | `InputMaybe<ComponentNewLocationInput>` |
| `maaps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `mode` | `InputMaybe<Scalars['ID']['input']>` |
| `myp` | `InputMaybe<Scalars['Float']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `offerScope` | `InputMaybe<Enum_Sp_Offerscope>` |
| `openask` | `InputMaybe<Scalars['ID']['input']>` |
| `panui` | `InputMaybe<Scalars['Boolean']['input']>` |
| `pics` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `price` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `resource_bookings` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `rikmash` | `InputMaybe<Scalars['ID']['input']>` |
| `sdate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `splited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `spnot` | `InputMaybe<Scalars['String']['input']>` |
| `unit` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `yat` | `InputMaybe<Scalars['ID']['input']>` |

### SpaceDocInput
| Field | Type |
|-------|------|
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `body` | `InputMaybe<Scalars['String']['input']>` |
| `file` | `InputMaybe<Scalars['ID']['input']>` |
| `fileName` | `InputMaybe<Scalars['String']['input']>` |
| `folder` | `InputMaybe<Scalars['String']['input']>` |
| `kind` | `InputMaybe<Enum_Spacedoc_Kind>` |
| `mime` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `sha256` | `InputMaybe<Scalars['String']['input']>` |
| `showTo` | `InputMaybe<Enum_Spacedoc_Showto>` |
| `size` | `InputMaybe<Scalars['Int']['input']>` |
| `storageKey` | `InputMaybe<Scalars['String']['input']>` |
| `tafkidim` | `InputMaybe<Scalars['ID']['input']>` |
| `uploadedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `url` | `InputMaybe<Scalars['String']['input']>` |

### StipendPaymentInput
| Field | Type |
|-------|------|
| `amount` | `InputMaybe<Scalars['Float']['input']>` |
| `confirmedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `confirmedBy` | `InputMaybe<Enum_Stipendpayment_Confirmedby>` |
| `costShare` | `InputMaybe<Scalars['Float']['input']>` |
| `cycleEnd` | `InputMaybe<Scalars['DateTime']['input']>` |
| `cycleStart` | `InputMaybe<Scalars['DateTime']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `equityCredit` | `InputMaybe<Scalars['Float']['input']>` |
| `equityDebit` | `InputMaybe<Scalars['Float']['input']>` |
| `equityMultiplier` | `InputMaybe<Scalars['Float']['input']>` |
| `funder` | `InputMaybe<Scalars['ID']['input']>` |
| `haluka` | `InputMaybe<Scalars['ID']['input']>` |
| `hours` | `InputMaybe<Scalars['Float']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `mode` | `InputMaybe<Enum_Stipendpayment_Mode>` |
| `note` | `InputMaybe<Scalars['String']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `recipient` | `InputMaybe<Scalars['ID']['input']>` |
| `repaid` | `InputMaybe<Scalars['Float']['input']>` |
| `status` | `InputMaybe<Enum_Stipendpayment_Status>` |
| `stipendRate` | `InputMaybe<Scalars['Float']['input']>` |
| `stipend_pledge` | `InputMaybe<Scalars['ID']['input']>` |
| `stipend_program` | `InputMaybe<Scalars['ID']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |

### StipendPledgeInput
| Field | Type |
|-------|------|
| `costShare` | `InputMaybe<Scalars['Float']['input']>` |
| `cycleSize` | `InputMaybe<Scalars['Int']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `end` | `InputMaybe<Scalars['DateTime']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `equityMultiplier` | `InputMaybe<Scalars['Float']['input']>` |
| `funder` | `InputMaybe<Scalars['ID']['input']>` |
| `initiatedBy` | `InputMaybe<Enum_Stipendpledge_Initiatedby>` |
| `lastSettledAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mode` | `InputMaybe<Enum_Stipendpledge_Mode>` |
| `monthlyCap` | `InputMaybe<Scalars['Float']['input']>` |
| `noticeCycles` | `InputMaybe<Scalars['Int']['input']>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `paidTotal` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `recipient` | `InputMaybe<Scalars['ID']['input']>` |
| `recourse` | `InputMaybe<Enum_Stipendpledge_Recourse>` |
| `revenueTrigger` | `InputMaybe<Scalars['Float']['input']>` |
| `scope` | `InputMaybe<Enum_Stipendpledge_Scope>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Stipendpledge_Status>` |
| `stipendRate` | `InputMaybe<Scalars['Float']['input']>` |
| `stipend_payments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_program` | `InputMaybe<Scalars['ID']['input']>` |
| `totalCap` | `InputMaybe<Scalars['Float']['input']>` |

### StipendProgramInput
| Field | Type |
|-------|------|
| `costShare` | `InputMaybe<Scalars['Float']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `end` | `InputMaybe<Scalars['DateTime']['input']>` |
| `entryCurrency` | `InputMaybe<Scalars['String']['input']>` |
| `entryRate` | `InputMaybe<Scalars['Float']['input']>` |
| `equityMultiplier` | `InputMaybe<Scalars['Float']['input']>` |
| `funder` | `InputMaybe<Scalars['ID']['input']>` |
| `matbea` | `InputMaybe<Scalars['ID']['input']>` |
| `mode` | `InputMaybe<Enum_Stipendprogram_Mode>` |
| `monthlyCap` | `InputMaybe<Scalars['Float']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `open_mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `proposedBy` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `revenueTrigger` | `InputMaybe<Scalars['Float']['input']>` |
| `scope` | `InputMaybe<Enum_Stipendprogram_Scope>` |
| `seekingFunder` | `InputMaybe<Scalars['Boolean']['input']>` |
| `spent` | `InputMaybe<Scalars['Float']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `status` | `InputMaybe<Enum_Stipendprogram_Status>` |
| `stipendRate` | `InputMaybe<Scalars['Float']['input']>` |
| `stipend_payments` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `totalCap` | `InputMaybe<Scalars['Float']['input']>` |

### StringFilterInput
| Field | Type |
|-------|------|
| `and` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |
| `between` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |
| `contains` | `InputMaybe<Scalars['String']['input']>` |
| `containsi` | `InputMaybe<Scalars['String']['input']>` |
| `endsWith` | `InputMaybe<Scalars['String']['input']>` |
| `eq` | `InputMaybe<Scalars['String']['input']>` |
| `eqi` | `InputMaybe<Scalars['String']['input']>` |
| `gt` | `InputMaybe<Scalars['String']['input']>` |
| `gte` | `InputMaybe<Scalars['String']['input']>` |
| `in` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |
| `lt` | `InputMaybe<Scalars['String']['input']>` |
| `lte` | `InputMaybe<Scalars['String']['input']>` |
| `ne` | `InputMaybe<Scalars['String']['input']>` |
| `nei` | `InputMaybe<Scalars['String']['input']>` |
| `not` | `InputMaybe<StringFilterInput>` |
| `notContains` | `InputMaybe<Scalars['String']['input']>` |
| `notContainsi` | `InputMaybe<Scalars['String']['input']>` |
| `notIn` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |
| `notNull` | `InputMaybe<Scalars['Boolean']['input']>` |
| `null` | `InputMaybe<Scalars['Boolean']['input']>` |
| `or` | `InputMaybe<Array<InputMaybe<Scalars['String']['input']>>>` |
| `startsWith` | `InputMaybe<Scalars['String']['input']>` |

### TafkidimInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `finnished_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `roleDescription` | `InputMaybe<Scalars['String']['input']>` |
| `skills` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `users_permissions_users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### TextTranslationInput
| Field | Type |
|-------|------|
| `engine` | `InputMaybe<Enum_Texttranslation_Engine>` |
| `firstSeenOn` | `InputMaybe<Scalars['String']['input']>` |
| `hash` | `InputMaybe<Scalars['String']['input']>` |
| `hits` | `InputMaybe<Scalars['Int']['input']>` |
| `key` | `InputMaybe<Scalars['String']['input']>` |
| `mode` | `InputMaybe<Enum_Texttranslation_Mode>` |
| `model` | `InputMaybe<Scalars['String']['input']>` |
| `quality` | `InputMaybe<Enum_Texttranslation_Quality>` |
| `source` | `InputMaybe<Scalars['String']['input']>` |
| `srcLang` | `InputMaybe<Enum_Texttranslation_Srclang>` |
| `text` | `InputMaybe<Scalars['String']['input']>` |
| `tgtLang` | `InputMaybe<Enum_Texttranslation_Tgtlang>` |

### TikunolamInput
| Field | Type |
|-------|------|
| `amort` | `InputMaybe<Scalars['String']['input']>` |
| `amortf` | `InputMaybe<Scalars['String']['input']>` |
| `amorth` | `InputMaybe<Scalars['String']['input']>` |
| `amorts` | `InputMaybe<Scalars['String']['input']>` |
| `amortt` | `InputMaybe<Scalars['String']['input']>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `more` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |

### TimegramaInput
| Field | Type |
|-------|------|
| `act` | `InputMaybe<Scalars['ID']['input']>` |
| `actt` | `InputMaybe<Scalars['ID']['input']>` |
| `ask` | `InputMaybe<Scalars['ID']['input']>` |
| `askm` | `InputMaybe<Scalars['ID']['input']>` |
| `askwant` | `InputMaybe<Scalars['ID']['input']>` |
| `date` | `InputMaybe<Scalars['DateTime']['input']>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `done` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finiapruval` | `InputMaybe<Scalars['ID']['input']>` |
| `haluka` | `InputMaybe<Scalars['ID']['input']>` |
| `maap` | `InputMaybe<Scalars['ID']['input']>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `matanot` | `InputMaybe<Scalars['ID']['input']>` |
| `matanotpend` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `open_mashaabim` | `InputMaybe<Scalars['ID']['input']>` |
| `open_mission` | `InputMaybe<Scalars['ID']['input']>` |
| `pendm` | `InputMaybe<Scalars['ID']['input']>` |
| `pmash` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson_proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `roster_period` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirutpend` | `InputMaybe<Scalars['ID']['input']>` |
| `stipend_payment` | `InputMaybe<Scalars['ID']['input']>` |
| `timer` | `InputMaybe<Scalars['ID']['input']>` |
| `tosplit` | `InputMaybe<Scalars['ID']['input']>` |
| `whatami` | `InputMaybe<Scalars['String']['input']>` |

### TimerInput
| Field | Type |
|-------|------|
| `activeMesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `appruved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finiapruvals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `finnish` | `InputMaybe<Scalars['DateTime']['input']>` |
| `forApruve` | `InputMaybe<Scalars['Boolean']['input']>` |
| `isActive` | `InputMaybe<Scalars['Boolean']['input']>` |
| `mashabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `rate` | `InputMaybe<Scalars['Float']['input']>` |
| `saveFiles` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `saveLinks` | `InputMaybe<Scalars['String']['input']>` |
| `saveText` | `InputMaybe<Scalars['String']['input']>` |
| `saved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `start` | `InputMaybe<Scalars['DateTime']['input']>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `timers` | `InputMaybe<Array<InputMaybe<ComponentNewTimesInput>>>` |
| `totalHours` | `InputMaybe<Scalars['Float']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### TosplitInput
| Field | Type |
|-------|------|
| `closesAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `cover` | `InputMaybe<Scalars['JSON']['input']>` |
| `finished` | `InputMaybe<Scalars['Boolean']['input']>` |
| `halukas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hervachti` | `InputMaybe<Array<InputMaybe<ComponentProjectsHervachtiInput>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `planState` | `InputMaybe<Enum_Tosplit_Planstate>` |
| `prectentage` | `InputMaybe<Scalars['Float']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratson_proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `siteShareHalukas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `site_share_contributions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `split_origin` | `InputMaybe<Enum_Tosplit_Split_Origin>` |
| `timegrama` | `InputMaybe<Scalars['ID']['input']>` |
| `trigger` | `InputMaybe<Enum_Tosplit_Trigger>` |
| `vots` | `InputMaybe<Array<InputMaybe<ComponentProjectsVotsInput>>>` |
| `whynow` | `InputMaybe<Scalars['String']['input']>` |

### TranslateInput
| Field | Type |
|-------|------|
| `amort` | `InputMaybe<Scalars['String']['input']>` |
| `amortf` | `InputMaybe<Scalars['String']['input']>` |
| `amorth` | `InputMaybe<Scalars['String']['input']>` |
| `amorts` | `InputMaybe<Scalars['String']['input']>` |
| `amortt` | `InputMaybe<Scalars['String']['input']>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `from` | `InputMaybe<Scalars['String']['input']>` |
| `lang` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `notes` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |

### UploadFileInput
| Field | Type |
|-------|------|
| `alternativeText` | `InputMaybe<Scalars['String']['input']>` |
| `caption` | `InputMaybe<Scalars['String']['input']>` |
| `ext` | `InputMaybe<Scalars['String']['input']>` |
| `folder` | `InputMaybe<Scalars['ID']['input']>` |
| `folderPath` | `InputMaybe<Scalars['String']['input']>` |
| `formats` | `InputMaybe<Scalars['JSON']['input']>` |
| `hash` | `InputMaybe<Scalars['String']['input']>` |
| `height` | `InputMaybe<Scalars['Int']['input']>` |
| `mime` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `previewUrl` | `InputMaybe<Scalars['String']['input']>` |
| `provider` | `InputMaybe<Scalars['String']['input']>` |
| `provider_metadata` | `InputMaybe<Scalars['JSON']['input']>` |
| `size` | `InputMaybe<Scalars['Float']['input']>` |
| `url` | `InputMaybe<Scalars['String']['input']>` |
| `width` | `InputMaybe<Scalars['Int']['input']>` |

### UploadFolderInput
| Field | Type |
|-------|------|
| `children` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `files` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `parent` | `InputMaybe<Scalars['ID']['input']>` |
| `path` | `InputMaybe<Scalars['String']['input']>` |
| `pathId` | `InputMaybe<Scalars['Int']['input']>` |

### UserKeyInput
| Field | Type |
|-------|------|
| `addedAt` | `InputMaybe<Scalars['Long']['input']>` |
| `algo` | `InputMaybe<Scalars['String']['input']>` |
| `devicePubB64` | `InputMaybe<Scalars['String']['input']>` |
| `label` | `InputMaybe<Scalars['String']['input']>` |
| `payload` | `InputMaybe<Scalars['JSON']['input']>` |
| `revokedAt` | `InputMaybe<Scalars['Long']['input']>` |
| `userId` | `InputMaybe<Scalars['String']['input']>` |

### UsersPermissionsLoginInput
| Field | Type |
|-------|------|
| `identifier` | `Scalars['String']['input']` |
| `password` | `Scalars['String']['input']` |
| `provider` | `Scalars['String']['input']` |

### UsersPermissionsRegisterInput
| Field | Type |
|-------|------|
| `email` | `Scalars['String']['input']` |
| `password` | `Scalars['String']['input']` |
| `username` | `Scalars['String']['input']` |

### UsersPermissionsRoleInput
| Field | Type |
|-------|------|
| `description` | `InputMaybe<Scalars['String']['input']>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `permissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `type` | `InputMaybe<Scalars['String']['input']>` |
| `users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### UsersPermissionsUserInput
| Field | Type |
|-------|------|
| `acts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `actsVali` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `api_keys` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `arr1` | `InputMaybe<Scalars['JSON']['input']>` |
| `arrdate` | `InputMaybe<Scalars['DateTime']['input']>` |
| `askeds` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `asks` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `askwants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `assistant_sessions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `autoTranslate` | `InputMaybe<Enum_Userspermissionsuser_Autotranslate>` |
| `auto_created_via` | `InputMaybe<Enum_Userspermissionsuser_Auto_Created_Via>` |
| `availability_pref` | `InputMaybe<Scalars['JSON']['input']>` |
| `bio` | `InputMaybe<Scalars['String']['input']>` |
| `blocked` | `InputMaybe<Scalars['Boolean']['input']>` |
| `chezin` | `InputMaybe<Scalars['ID']['input']>` |
| `city` | `InputMaybe<Scalars['String']['input']>` |
| `confirmationToken` | `InputMaybe<Scalars['String']['input']>` |
| `confirmed` | `InputMaybe<Scalars['Boolean']['input']>` |
| `cuntries` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `currency` | `InputMaybe<Scalars['String']['input']>` |
| `cv_extracted_at` | `InputMaybe<Scalars['DateTime']['input']>` |
| `cv_extraction` | `InputMaybe<Scalars['JSON']['input']>` |
| `cv_url` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `deals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `declarationAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `declarationLang` | `InputMaybe<Scalars['String']['input']>` |
| `declarationVersion` | `InputMaybe<Scalars['String']['input']>` |
| `declined` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `declinedByP` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `declinedm` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `device_token` | `InputMaybe<Scalars['String']['input']>` |
| `discordlink` | `InputMaybe<Scalars['String']['input']>` |
| `discovery_pref` | `InputMaybe<Scalars['ID']['input']>` |
| `email` | `InputMaybe<Scalars['String']['input']>` |
| `fblink` | `InputMaybe<Scalars['String']['input']>` |
| `filtertags` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `findableByAgents` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finiapruvals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `finnished_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `forum_last_seens` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `frd` | `InputMaybe<Enum_Userspermissionsuser_Frd>` |
| `free_person` | `InputMaybe<Scalars['Int']['input']>` |
| `githubId` | `InputMaybe<Scalars['String']['input']>` |
| `githubLinkedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `githubLogin` | `InputMaybe<Scalars['String']['input']>` |
| `githublink` | `InputMaybe<Scalars['String']['input']>` |
| `haamadas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `halukasend` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `halukasres` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `haskama` | `InputMaybe<Scalars['Long']['input']>` |
| `haskamac` | `InputMaybe<Scalars['Long']['input']>` |
| `haskamaz` | `InputMaybe<Scalars['Long']['input']>` |
| `hatzaas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `hervachti` | `InputMaybe<Scalars['Float']['input']>` |
| `hidePresence` | `InputMaybe<Scalars['Boolean']['input']>` |
| `iGotMOneyForSheirut` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `isSigned` | `InputMaybe<Scalars['Boolean']['input']>` |
| `lang` | `InputMaybe<Enum_Userspermissionsuser_Lang>` |
| `lat` | `InputMaybe<Scalars['Float']['input']>` |
| `levManualAlready` | `InputMaybe<Scalars['Boolean']['input']>` |
| `lng` | `InputMaybe<Scalars['Float']['input']>` |
| `location` | `InputMaybe<Array<InputMaybe<ComponentNewLocationInput>>>` |
| `machshirs` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashaabims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mashabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot_recipe_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `matanot_recipe_resources` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `match_suggestions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mesimabetahaliches` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `messages` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `mission_offers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `missions_i_can_do` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `moachManualAlready` | `InputMaybe<Scalars['Boolean']['input']>` |
| `nameArabic` | `InputMaybe<Scalars['String']['input']>` |
| `nameCyrillic` | `InputMaybe<Scalars['String']['input']>` |
| `nameHebrew` | `InputMaybe<Scalars['String']['input']>` |
| `nameLatin` | `InputMaybe<Scalars['String']['input']>` |
| `nego_mashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negotiations` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negotiationsIparticipante` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `noMail` | `InputMaybe<Scalars['Boolean']['input']>` |
| `noMoachGuide` | `InputMaybe<Scalars['Boolean']['input']>` |
| `noOfHoursProject1` | `InputMaybe<Scalars['Float']['input']>` |
| `onboarding_status` | `InputMaybe<Enum_Userspermissionsuser_Onboarding_Status>` |
| `onboarding_track` | `InputMaybe<Enum_Userspermissionsuser_Onboarding_Track>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `opportunities` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `orders_held` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `outreach_received` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `outreach_sent` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `owned_matanots` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `password` | `InputMaybe<Scalars['String']['input']>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendmsforme` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `personal_project` | `InputMaybe<Scalars['ID']['input']>` |
| `pgishas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pgishasPendStrat` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pgishauserpends` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pgishausers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pledges` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `positionsAuthor` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `preferCards` | `InputMaybe<Scalars['Boolean']['input']>` |
| `pricing_pref` | `InputMaybe<Scalars['JSON']['input']>` |
| `profilManualAlready` | `InputMaybe<Scalars['Boolean']['input']>` |
| `profilePic` | `InputMaybe<Scalars['ID']['input']>` |
| `project_plan_boards` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `projects_1s` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `provider` | `InputMaybe<Scalars['String']['input']>` |
| `radius` | `InputMaybe<Scalars['Long']['input']>` |
| `ratson_proposals` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratson_shares` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratsons` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `ratsons_offered` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `resetPasswordToken` | `InputMaybe<Scalars['String']['input']>` |
| `resource_bookings` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `rikmashes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `rishonvesopen` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `role` | `InputMaybe<Scalars['ID']['input']>` |
| `sales` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sales_as_customer` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sales_reported` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirutnegos` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirutpends` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheiruts` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheiruts_iCanGetMonay` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `shekelsPerHoureProject1` | `InputMaybe<Scalars['Float']['input']>` |
| `site_share_contributions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `skills` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `socketId` | `InputMaybe<Scalars['String']['input']>` |
| `sphmin` | `InputMaybe<Scalars['Float']['input']>` |
| `sps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_payments_funded` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_payments_received` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_pledges_funded` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_pledges_received` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `stipend_programs_funded` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `tafkidims` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `telegramId` | `InputMaybe<Scalars['String']['input']>` |
| `timeForVid` | `InputMaybe<Scalars['DateTime']['input']>` |
| `timers` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `twiterlink` | `InputMaybe<Scalars['String']['input']>` |
| `username` | `InputMaybe<Scalars['String']['input']>` |
| `vallues` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `valueNoticeSeen` | `InputMaybe<Scalars['Boolean']['input']>` |
| `videoval` | `InputMaybe<Scalars['Boolean']['input']>` |
| `votes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `wants` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `welcom_tops` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `work_ways` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `worldwideAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `worldwideLang` | `InputMaybe<Scalars['String']['input']>` |
| `worldwideVersion` | `InputMaybe<Scalars['String']['input']>` |
| `zohars` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### VallueInput
| Field | Type |
|-------|------|
| `decisions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `decisionsles` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `descrip` | `InputMaybe<Scalars['String']['input']>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `ratsons` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `valueName` | `InputMaybe<Scalars['String']['input']>` |

### VoteInput
| Field | Type |
|-------|------|
| `deas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `decision` | `InputMaybe<Scalars['ID']['input']>` |
| `hazbaah` | `InputMaybe<Scalars['ID']['input']>` |
| `item_idx` | `InputMaybe<Scalars['Int']['input']>` |
| `item_kind` | `InputMaybe<Enum_Vote_Item_Kind>` |
| `matanotpend` | `InputMaybe<Scalars['ID']['input']>` |
| `nego` | `InputMaybe<Scalars['ID']['input']>` |
| `ok` | `InputMaybe<Scalars['Boolean']['input']>` |
| `order` | `InputMaybe<Scalars['Int']['input']>` |
| `ratson` | `InputMaybe<Scalars['ID']['input']>` |
| `ratson_proposal` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `sheirutpend` | `InputMaybe<Scalars['ID']['input']>` |
| `timer` | `InputMaybe<Scalars['ID']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `what` | `InputMaybe<Scalars['Boolean']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |

### WantInput
| Field | Type |
|-------|------|
| `amountalready` | `InputMaybe<Scalars['Float']['input']>` |
| `appruved` | `InputMaybe<Scalars['Boolean']['input']>` |
| `archived` | `InputMaybe<Scalars['Boolean']['input']>` |
| `finnish` | `InputMaybe<Scalars['DateTime']['input']>` |
| `halukas` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `monters` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `sheirut` | `InputMaybe<Scalars['ID']['input']>` |
| `starte` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### WelcomTopInput
| Field | Type |
|-------|------|
| `clicked` | `InputMaybe<Scalars['Boolean']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |

### WhatandwhyInput
| Field | Type |
|-------|------|
| `what` | `InputMaybe<Scalars['Boolean']['input']>` |
| `why` | `InputMaybe<Scalars['String']['input']>` |

### WorkWayInput
| Field | Type |
|-------|------|
| `missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `negopendmissions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `open_missions` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `pendms` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `projects` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `workWayName` | `InputMaybe<Scalars['String']['input']>` |

### YatInput
| Field | Type |
|-------|------|
| `modes` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |
| `name` | `InputMaybe<Scalars['String']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `sps` | `InputMaybe<Array<InputMaybe<Scalars['ID']['input']>>>` |

### ZoharInput
| Field | Type |
|-------|------|
| `allSubmited` | `InputMaybe<Scalars['Boolean']['input']>` |
| `done` | `InputMaybe<Scalars['Boolean']['input']>` |
| `mesimabetahalich` | `InputMaybe<Scalars['ID']['input']>` |
| `project` | `InputMaybe<Scalars['ID']['input']>` |
| `publishedAt` | `InputMaybe<Scalars['DateTime']['input']>` |
| `users_permissions_user` | `InputMaybe<Scalars['ID']['input']>` |
| `weekSt` | `InputMaybe<Scalars['Date']['input']>` |

---

## 🔍 Filter Input Types (150)

Used for querying/filtering content. Each content type has a corresponding filter input.

<details>
<summary>Click to expand all 150 filter types</summary>

#### ActFiltersInput
Fields: `and`, `createdAt`, `dateF`, `dateS`, `des`, `externalId`, `forums`, `fulfillment_step`, `handoffs`, `hashivut`, `id`, `isAssigned`, `link`, `locale`, `localizations`, `mesimabetahaliches`, `my`, `myIshur`, `naasa`, `negopendmissions`, `not`, `open_mission`, `or`, `order`, `order_line`, `partofs`, `pendm`, `project`, `publishedAt`, `shem`, `source`, `status`, `tafkidims`, `taskdis`, `timegrama`, `timers`, `updatedAt`, `userAndIshur`, `vali`, `valiIshur`

#### ActtFiltersInput
Fields: `and`, `createdAt`, `id`, `link`, `name`, `not`, `or`, `publishedAt`, `timegrama`, `updatedAt`

#### AiKeyFiltersInput
Fields: `and`, `cipher`, `createdAt`, `id`, `last4`, `not`, `or`, `provider`, `testedAt`, `updatedAt`, `userId`

#### AmanaAnswerFiltersInput
Fields: `and`, `because`, `createdAt`, `hear`, `id`, `intention`, `key`, `lang`, `not`, `or`, `place`, `proposal`, `say`, `saying`, `stop`, `text`, `updatedAt`, `voter`

#### AmanaIntentionFiltersInput
Fields: `and`, `clause`, `createdAt`, `id`, `key`, `not`, `note`, `or`, `updatedAt`

#### AmanaProposalFiltersInput
Fields: `and`, `author`, `base`, `candidateText`, `candidateVersion`, `createdAt`, `decidedAt`, `id`, `intention`, `key`, `kind`, `lang`, `not`, `or`, `origin`, `part`, `sameMeaning`, `source`, `state`, `updatedAt`, `words`

#### AmanaSayingFiltersInput
Fields: `about`, `and`, `createdAt`, `disagrees`, `id`, `key`, `kind`, `lang`, `not`, `or`, `original`, `source`, `sourceCheckedAt`, `sourceUrl`, `state`, `updatedAt`, `words`

#### AmanaSignatureFiltersInput
Fields: `and`, `createdAt`, `endedAt`, `endedBy`, `id`, `key`, `name`, `not`, `or`, `saying`, `signedAt`, `signedBy`, `signer`, `text`, `updatedAt`

#### AmanaTextFiltersInput
Fields: `and`, `createdAt`, `id`, `key`, `lang`, `lockedAt`, `not`, `or`, `parts`, `source`, `state`, `text`, `updatedAt`, `version`

#### AmanaVersionFiltersInput
Fields: `and`, `clause`, `createdAt`, `id`, `intentions`, `key`, `lockedAt`, `not`, `number`, `or`, `previous`, `state`, `updatedAt`

#### ApiKeyFiltersInput
Fields: `allowed_origins`, `and`, `callback_url`, `createdAt`, `env`, `expiresAt`, `id`, `key_hash`, `key_prefix`, `lastUsedAt`, `name`, `not`, `or`, `project`, `quotaPerDay`, `revoked`, `scopes`, `updatedAt`, `users_permissions_user`, `webhook_events`

#### ArgumentFiltersInput
Fields: `and`, `arguments`, `authorEmail`, `authorExternalId`, `authorName`, `authorType`, `body`, `createdAt`, `id`, `negotiation`, `not`, `or`, `parent`, `position`, `publishedAt`, `stance`, `updatedAt`, `voters`, `votes`

#### AskFiltersInput
Fields: `and`, `archived`, `chat`, `createdAt`, `forums`, `id`, `lapsedAt`, `negopendmissions`, `not`, `open_mission`, `or`, `partofs`, `project`, `publishedAt`, `shiftsMax`, `shiftsMin`, `timegrama`, `updatedAt`, `users_permissions_user`, `vots`

#### AskmFiltersInput
Fields: `and`, `archived`, `as_project`, `chat`, `createdAt`, `forum`, `id`, `isSelfProposal`, `nego_mashes`, `not`, `open_mashaabim`, `or`, `partofs`, `pendingMainVote`, `pmash`, `project`, `publishedAt`, `sp`, `timegrama`, `updatedAt`, `users_permissions_user`, `vots`

#### AskwantFiltersInput
Fields: `and`, `archived`, `chat`, `createdAt`, `forum`, `id`, `not`, `or`, `project`, `sheirut`, `timegrama`, `updatedAt`, `users_permissions_user`, `vots`

#### AssistantSessionFiltersInput
Fields: `and`, `appliedAt`, `chezin`, `claimEmail`, `claimExpiresAt`, `createdAt`, `id`, `kind`, `lang`, `not`, `or`, `project`, `ratson`, `revisions`, `shareExpiresAt`, `shareKey`, `sourceText`, `startedVia`, `state`, `status`, `updatedAt`, `user`, `version`

#### BakashaFiltersInput
Fields: `and`, `createdAt`, `furfiled`, `id`, `mashaabim`, `matanot`, `name`, `not`, `or`, `publishedAt`, `updatedAt`

#### CategoryFiltersInput
Fields: `active`, `and`, `createdAt`, `description`, `id`, `locale`, `localizations`, `matanots`, `name`, `not`, `or`, `parent`, `position`, `project`, `publishedAt`, `ratsons`, `sheiruts`, `slug`, `updatedAt`

#### ChezinFiltersInput
Fields: `and`, `assistant_sessions`, `countries`, `createdAt`, `deffinitions`, `email`, `fullAgreement`, `id`, `invitedBy`, `locale`, `localizations`, `myQuotes`, `name`, `noMail`, `noOpHours`, `not`, `or`, `phoneNumber`, `publishedAt`, `shekelsPerHoure`, `signupLang`, `signupNudgeAt`, `source`, `updatedAt`, `users_permissions_user`

#### ClauseFiltersInput
Fields: `and`, `authorExternalId`, `authorType`, `body`, `confirmedByAuthor`, `createdAt`, `id`, `issue`, `negotiation`, `not`, `or`, `origin`, `position`, `publishedAt`, `stanceValue`, `updatedAt`

#### ConsentEventFiltersInput
Fields: `action`, `actor`, `and`, `createdAt`, `eventId`, `id`, `not`, `or`, `payload`, `stateRoot`, `subjectId`, `subjectType`, `ts`, `updatedAt`

#### ContentReportFiltersInput
Fields: `and`, `answerUntil`, `authors`, `caseId`, `copy`, `createdAt`, `held`, `heldUntil`, `id`, `inImage`, `itemId`, `itemType`, `lang`, `log`, `not`, `or`, `outcome`, `page`, `reason`, `reporterId`, `status`, `updatedAt`, `wantsReply`, `words`

#### ConventionTextFiltersInput
Fields: `and`, `conventionText`, `createdAt`, `id`, `locale`, `localizations`, `not`, `or`, `publishedAt`, `type`, `updatedAt`

#### CuntryFiltersInput
Fields: `alpha2`, `alpha3`, `and`, `createdAt`, `deffinitions`, `free_people`, `id`, `locale`, `localizations`, `name`, `negotiations`, `not`, `or`, `projects`, `publishedAt`, `signingNumber`, `updatedAt`, `users`

#### DeaFiltersInput
Fields: `and`, `createdAt`, `desc`, `head`, `id`, `not`, `or`, `publishedAt`, `solutions`, `updatedAt`, `votes`

#### DealFiltersInput
Fields: `and`, `costumers`, `createdAt`, `id`, `not`, `or`, `publishedAt`, `salers`, `updatedAt`

#### DecisionFiltersInput
Fields: `and`, `archEndsMembership`, `archMashabetahalich`, `archMatanot`, `archMember`, `archMesimabetahalich`, `archOpenMashaabim`, `archOpenMission`, `archScope`, `archSource`, `archWhy`, `archived`, `createdAt`, `decisionName`, `discord`, `drive`, `forums`, `fulfillmentStep`, `github`, `id`, `kind`, `matanot`, `moreHours`, `negoarch`, `negodes`, `negom`, `negopromo`, `negos`, `negostip`, `newCodeLicense`, `newCodeLicenseYears`, `newDormancyDays`, `newFlink`, `newHours`, `newLook`, `newNameKind`, `newPlaybook`, `newPromoPolicy`, `newSlug`, `newSplitRule`, `newWlink`, `newname`, `newprides`, `newpubdes`, `not`, `or`, `playbookDoc`, `playbookRole`, `pluginChange`, `projects`, `promotion`, `publishedAt`, `question`, `questionRef`, `receiptDeal`, `rikma_event`, `rikma_stake`, `sale`, `stipFunder`, `stipRecipient`, `stipendPledge`, `stipendProgram`, `swapDeadline`, `swapFrom`, `swapGive`, `swapPlan`, `swapSilence`, `swapStatus`, `swapTake`, `swapTo`, `targetKind`, `timegrama`, `timtoM`, `twitter`, `updatedAt`, `valluesadd`, `valluesles`, `votes`, `vots`, `whatsapp`

#### DeffinitionFiltersInput
Fields: `and`, `countries`, `createdAt`, `deffinitionName`, `free_people`, `id`, `locale`, `localizations`, `not`, `or`, `projects`, `publishedAt`, `updatedAt`

#### DemoRequestFiltersInput
Fields: `and`, `callActId`, `coordActId`, `createdAt`, `email`, `goal`, `id`, `lang`, `meetingId`, `meetingLink`, `name`, `not`, `notes`, `or`, `page`, `phone`, `preferredTime`, `publishedAt`, `scheduledAt`, `source`, `status`, `timeMode`, `track`, `updatedAt`, `userId`

#### DiscoveryPrefFiltersInput
Fields: `allowDrafts`, `allowSendFor`, `and`, `channels`, `compensationAccept`, `createdAt`, `externalSearch`, `id`, `maxPerWeek`, `mode`, `not`, `offering`, `or`, `seeking`, `updatedAt`, `user`

#### EventRegistrationFiltersInput
Fields: `and`, `answers`, `consentAt`, `consentText`, `createdAt`, `email`, `event`, `id`, `joinedAt`, `lang`, `lead`, `name`, `not`, `or`, `phone`, `project`, `ref`, `sent`, `sessionKey`, `sourceUrl`, `status`, `token`, `updatedAt`, `user`, `utm`

#### FiltertagFiltersInput
Fields: `and`, `createdAt`, `id`, `locale`, `localizations`, `name`, `not`, `or`, `publishedAt`, `updatedAt`, `users_permissions_users`

#### FiniapruvalFiltersInput
Fields: `and`, `archived`, `createdAt`, `finnished_mission`, `forum`, `id`, `isTimerSave`, `iskvua`, `mesimabetahalich`, `missname`, `month`, `noofhours`, `not`, `or`, `partofs`, `perhour`, `project`, `publishedAt`, `timegrama`, `timer`, `updatedAt`, `users_permissions_user`, `vots`, `why`

#### FinnishedMissionFiltersInput
Fields: `and`, `createdAt`, `descrip`, `finiapruvals`, `finish`, `hearotMeyuchadot`, `id`, `idYesod`, `isFinished`, `isMust`, `isNotFinished`, `isglobal`, `iskvua`, `locale`, `localizations`, `mesimabetahalich`, `mission`, `missionName`, `month`, `noofhours`, `not`, `or`, `perhour`, `project`, `publishedAt`, `start`, `tafkidims`, `total`, `updatedAt`, `users_permissions_user`, `why`

#### ForumFiltersInput
Fields: `acts`, `and`, `askm`, `asks`, `askwant`, `createdAt`, `decisions`, `done`, `finiapruvals`, `forum_last_seens`, `haluka`, `id`, `lead`, `maaps`, `mashabetahalich`, `matanotpend`, `mesimabetahaliches`, `messages`, `not`, `or`, `partofs`, `pendms`, `pgisha`, `pmashes`, `project`, `project_plan_boards`, `publishedAt`, `ratson`, `ratson_proposal`, `sheirutpend`, `sheiruts`, `spec`, `subject`, `updatedAt`

#### ForumLastSeenFiltersInput
Fields: `and`, `archived`, `createdAt`, `forum`, `id`, `lastReadAt`, `not`, `or`, `updatedAt`, `users_permissions_user`

#### FulfillmentStepFiltersInput
Fields: `and`, `archived`, `batching`, `consentState`, `consentedBy`, `createdAt`, `decisions`, `dueHours`, `effect`, `exportAddress`, `fields`, `id`, `matanots`, `member`, `mesimabetahalich`, `name`, `not`, `or`, `per`, `position`, `product_variants`, `project`, `proposedBy`, `routing`, `scope`, `tafkidim`, `target`, `updatedAt`, `waveAt`, `when`

#### FxRateFiltersInput
Fields: `and`, `base`, `createdAt`, `date`, `fetchedAt`, `id`, `not`, `or`, `rates`, `source`, `updatedAt`

#### GrowthProspectFiltersInput
Fields: `activity`, `and`, `category`, `city`, `country`, `createdAt`, `createdByUid`, `dedupeKeys`, `email`, `fieldSources`, `followUpAt`, `furthest`, `id`, `keywords`, `lang`, `name`, `nextAction`, `not`, `notes`, `onboarding`, `openedAt`, `or`, `outreach`, `phone`, `profile`, `region`, `research`, `rikmaId`, `services`, `size`, `sources`, `stage`, `stageChangedAt`, `uid`, `updatedAt`, `website`

#### HaamadaFiltersInput
Fields: `amount`, `and`, `comition`, `createdAt`, `haamadapruv`, `id`, `isReturned`, `not`, `open_mashaabims`, `or`, `project`, `publishedAt`, `rikmashes`, `updatedAt`, `users_permissions_user`

#### HaamadapruvFiltersInput
Fields: `and`, `archived`, `createdAt`, `haamada`, `id`, `not`, `open_mashaabim`, `or`, `project`, `publishedAt`, `updatedAt`, `vots`

#### HalukaFiltersInput
Fields: `adjustDirection`, `adjustReason`, `amount`, `and`, `autoApproved`, `chatre`, `confirmed`, `createdAt`, `dueAt`, `entryCurrency`, `entryRate`, `forum`, `id`, `isSiteShare`, `locale`, `localizations`, `matbea`, `not`, `or`, `overdueAt`, `project`, `proposedAmount`, `publishedAt`, `ratson_share`, `recive_project`, `senderconf`, `settledAt`, `settledBy`, `sheirut`, `site_share_contribution`, `source_tosplit`, `stipend_payment`, `timegrama`, `topUpOf`, `topUps`, `tosplit`, `transfer`, `transferStatus`, `updatedAt`, `userrecive`, `usersend`, `ushar`, `want`

#### HatzaaFiltersInput
Fields: `and`, `createdAt`, `id`, `noofhours`, `not`, `open_mission`, `or`, `perhoure`, `publishedAt`, `untilwhen`, `updatedAt`, `users_permissions_user`, `vots`

#### HazbaahFiltersInput
Fields: `and`, `approved`, `createdAt`, `id`, `not`, `or`, `publishedAt`, `updatedAt`, `votes`

#### I18NLocaleFiltersInput
Fields: `and`, `code`, `createdAt`, `id`, `name`, `not`, `or`, `updatedAt`

#### IssueFiltersInput
Fields: `and`, `clauses`, `createdAt`, `id`, `negotiation`, `not`, `or`, `order`, `origin`, `publishedAt`, `title`, `updatedAt`

#### LeadActivityFiltersInput
Fields: `actor`, `and`, `at`, `body`, `createdAt`, `direction`, `fromStatus`, `id`, `kind`, `lead`, `meetingId`, `not`, `or`, `toStatus`, `updatedAt`

#### LeadFiltersInput
Fields: `act`, `activities`, `address`, `and`, `anonymizedAt`, `city`, `consentAt`, `consentText`, `createdAt`, `currencyCode`, `customer_user`, `dedupeKey`, `details`, `email`, `estimatedValue`, `externalId`, `followUpAt`, `forum`, `id`, `lang`, `lastActivityAt`, `message`, `name`, `nextAction`, `not`, `or`, `orders`, `organization`, `owner`, `pausedNote`, `pausedReason`, `phone`, `previousLead`, `products`, `project`, `sales`, `sheirut`, `source`, `sourceKey`, `sourceLabel`, `sourceUrl`, `status`, `updatedAt`, `utm`, `variant`

#### MaagadFiltersInput
Fields: `and`, `canonical_desc`, `categories`, `chat_forum`, `createdAt`, `frequency`, `id`, `lat`, `lng`, `members`, `name`, `not`, `offers`, `open_mashaabims`, `open_missions`, `or`, `origin`, `pinecone_id`, `process`, `publishedAt`, `radius`, `ratsons`, `scope`, `status_maagad`, `updatedAt`, `vallues`, `viability_hint`

#### MaagadMemberFiltersInput
Fields: `amount_paid`, `and`, `atcost_ceiling`, `createdAt`, `envelope_at_sign`, `id`, `joinedAt`, `leftAt`, `maagad`, `not`, `options`, `or`, `price_window_until`, `publishedAt`, `ratson`, `refund_due`, `sheirutpend`, `signedAt`, `signed_offer`, `sponsor`, `status_member`, `updatedAt`, `user`, `visibility`, `waitingSince`

#### MaagadOfferFiltersInput
Fields: `and`, `below_min_mode`, `cancellation_terms`, `createdAt`, `currency`, `cycle_terms`, `description`, `id`, `maagad`, `matanot`, `max_participants`, `min_participants`, `not`, `options`, `or`, `price_announced`, `price_current`, `price_envelope`, `price_lock_at`, `price_notice_until`, `price_tiers`, `proposer_project`, `proposer_user`, `publishedAt`, `recurrence`, `sign_deadline`, `signed_count`, `signed_members`, `status_offer`, `title`, `unit_price`, `updatedAt`

#### MaapFiltersInput
Fields: `and`, `archived`, `createdAt`, `cycleEnd`, `cycleIndex`, `cycleStart`, `forum`, `id`, `isAcceptanceMaap`, `isSelfProposal`, `locale`, `localizations`, `mashabetahalich`, `name`, `negos`, `not`, `open_mashaabim`, `or`, `partofs`, `pmash`, `project`, `publishedAt`, `quantityDelivered`, `rikmash`, `sheirut_fulfillments`, `sp`, `timegrama`, `unit`, `unitPrice`, `updatedAt`, `vots`

#### MachshirFiltersInput
Fields: `and`, `archived`, `createdAt`, `id`, `jsoni`, `not`, `or`, `projects`, `publishedAt`, `updatedAt`, `users_permissions_user`

#### MashaabimFiltersInput
Fields: `and`, `bakashas`, `createdAt`, `descrip`, `id`, `kindOf`, `linkto`, `locale`, `localizations`, `mashabetahaliches`, `matanots`, `name`, `negos`, `not`, `open_mashaabims`, `or`, `pmashes`, `price`, `projects`, `publishedAt`, `ratsons`, `sps`, `updatedAt`, `users_permissions_users`

#### MashabetahalichFiltersInput
Fields: `accounting`, `allowOverdelivery`, `and`, `archiveEffectiveFrom`, `archive_decisions`, `createdAt`, `currency`, `cycleSize`, `descrip`, `dormancyDays`, `end`, `entryCurrency`, `entryRate`, `finnished`, `forappruval`, `forums`, `hoursassigned`, `howmanyhoursalready`, `id`, `isMust`, `isStipend`, `isYesod`, `kindOf`, `lifecycle`, `lowStockAt`, `maaps`, `mashaabim`, `matanot_recipe_resources`, `name`, `not`, `or`, `owner_project`, `partofs`, `perhour`, `pmash`, `pricePerUnit`, `project`, `publishedAt`, `quantityAssigned`, `quantityConsumed`, `quantityDelivered`, `recurring`, `reservedQuantity`, `rikmash`, `start`, `status_mashab`, `stipend_pledge`, `summarizeOnClose`, `timegrama`, `timers`, `unit`, `updatedAt`, `users_permissions_user`

#### MatanotFiltersInput
Fields: `and`, `appruved`, `archiveEffectiveFrom`, `archive_decisions`, `archived`, `attributes`, `bakashas`, `categories`, `createdAt`, `currency`, `decision`, `deliveryOptions`, `desc`, `discoveryKeywords`, `entryCurrency`, `entryRate`, `estimatedPrice`, `externalKey`, `finnishDate`, `fixPrice`, `hasVariants`, `hideFromDiscovery`, `id`, `kindOf`, `lat`, `leadTimeHours`, `lifecycle`, `lng`, `locale`, `localizations`, `location`, `lowStockAt`, `marginPct`, `mashaabims`, `matanot_recipe_missions`, `matanot_recipe_resources`, `matanotpend`, `maxOrder`, `maxsaleyearone`, `maxsaleyearsec`, `minOrder`, `minsaleyearone`, `minsaleyearsec`, `missions`, `name`, `negos`, `not`, `oneForeProject`, `options`, `or`, `origin`, `owner_user`, `partofs`, `price`, `priceMax`, `priceMin`, `pricingMode`, `process`, `projectcreates`, `publishedAt`, `quant`, `radius`, `ratson`, `ratson_proposals`, `ratsons`, `sale`, `sales`, `sheirut_fulfillments`, `sheirutpends`, `sheiruts`, `shopNote`, `source_proposals`, `sp`, `startDate`, `status_of_voting`, `stockTotal`, `stockUnlimited`, `timegrama`, `unit`, `unlimited`, `updatedAt`, `variantAxes`, `variants`

#### MatanotRecipeMissionFiltersInput
Fields: `and`, `assignedMember`, `atCustomer`, `costShape`, `createdAt`, `hoursPerUnit`, `id`, `matanot`, `mesimabetahalich`, `mode`, `nego`, `not`, `notes`, `or`, `partof`, `pendm`, `publishedAt`, `ratePerHour`, `stepCapacity`, `unitsPerProduct`, `updatedAt`

#### MatanotRecipeResourceFiltersInput
Fields: `and`, `archived`, `archivedAt`, `assignedMember`, `atCustomer`, `costShape`, `createdAt`, `id`, `kindOf`, `mashabetahalich`, `matanot`, `mode`, `nego`, `not`, `notes`, `or`, `pmash`, `priceMode`, `pricePerUnit`, `product_variant`, `publishedAt`, `quantityPerUnit`, `stepCapacity`, `updatedAt`

#### MatanotpendFiltersInput
Fields: `and`, `createdAt`, `forums`, `id`, `matanot`, `negos`, `not`, `or`, `publishedAt`, `resolvedAt`, `status_pend`, `timegrama`, `updatedAt`, `votes`

#### MatbeaFiltersInput
Fields: `and`, `code`, `createdAt`, `halukas`, `id`, `locale`, `localizations`, `mashabetahaliches`, `matanots`, `name`, `not`, `or`, `publishedAt`, `ratson_proposals`, `simbol`, `stipend_payments`, `stipend_pledges`, `stipend_programs`, `updatedAt`

#### MatchSuggestionFiltersInput
Fields: `and`, `createdAt`, `id`, `kind`, `matchedOn`, `not`, `notifiedAt`, `open_mashaabim`, `open_mission`, `or`, `score`, `source`, `status`, `updatedAt`, `user`

#### MesimabetahalichFiltersInput
Fields: `activeTimer`, `acts`, `admaticedai`, `and`, `archiveEffectiveFrom`, `archive_decisions`, `baseRate`, `createdAt`, `dates`, `decisions`, `descrip`, `dormancyDays`, `entryCurrency`, `entryRate`, `finiapruvals`, `finnished`, `finnished_missions`, `forappruval`, `forums`, `hearotMeyuchadot`, `hoursassinged`, `howmanyhoursalready`, `id`, `isMust`, `isYesod`, `isglobal`, `iskvua`, `lifecycle`, `matanot_recipe_missions`, `mission`, `monter`, `monters`, `name`, `not`, `open_missions`, `or`, `partofs`, `perhour`, `privatlinks`, `project`, `publicklinks`, `publishedAt`, `seeders`, `sheirut_fulfillments`, `shiftRules`, `shiftRulesAt`, `shiftsMax`, `shiftsMin`, `start`, `status`, `stipendCostShare`, `stipendFunder`, `stipendMode`, `stipendRate`, `stipend_pledges`, `stname`, `tafkidims`, `timegramas`, `timer`, `timers`, `totalHoursSaved`, `updatedAt`, `users_permissions_user`, `zohars`

#### MessageFiltersInput
Fields: `and`, `archived`, `content`, `createdAt`, `editHistory`, `fid`, `forum`, `guestName`, `id`, `not`, `or`, `publishedAt`, `raplyTo`, `replys`, `seen`, `updatedAt`, `users_permissions_user`, `via`, `when`

#### MissionFiltersInput
Fields: `and`, `createdAt`, `descrip`, `embedding_id`, `finnished_missions`, `id`, `kindOf`, `locale`, `localizations`, `matanots`, `mesimabetahaliches`, `missionName`, `mission_offers`, `negos`, `not`, `open_missions`, `or`, `pendms`, `projects`, `publishedAt`, `ratsons`, `skills`, `synonyms`, `tafkidims`, `updatedAt`, `usage_count`, `users_can_do`, `work_ways`

#### MissionOfferFiltersInput
Fields: `active`, `and`, `archived`, `createdAt`, `currency`, `descrip`, `entryCurrency`, `entryRate`, `hours`, `id`, `location`, `mission`, `name`, `not`, `note`, `or`, `perhour`, `price`, `publishedAt`, `updatedAt`, `users_permissions_user`

#### ModeFiltersInput
Fields: `and`, `createdAt`, `id`, `name`, `not`, `or`, `publishedAt`, `sps`, `updatedAt`, `yat`

#### MonterFiltersInput
Fields: `and`, `ani`, `archived`, `createdAt`, `done`, `finish`, `id`, `mesimabetahalich`, `not`, `or`, `sale`, `sheirut`, `start`, `updatedAt`, `want`

#### NegoFiltersInput
Fields: `acceptedAt`, `and`, `createdAt`, `decision`, `des`, `fixprice`, `id`, `kindOf`, `location`, `maap`, `mashaabims`, `matanot`, `matanotpend`, `missions`, `name`, `not`, `or`, `price`, `proposedHours`, `proposedPrice`, `proposedQuantity`, `publishedAt`, `quant`, `ratson_proposal`, `recipeMission`, `recipeResource`, `rejectedAt`, `updatedAt`, `votes`

#### NegoMashFiltersInput
Fields: `and`, `askm`, `createdAt`, `cycleSize`, `descrip`, `easy`, `hm`, `id`, `isOriginal`, `kindOf`, `linkto`, `location`, `name`, `not`, `open_mashaabim`, `or`, `ordern`, `pmash`, `price`, `proposedBy`, `publishedAt`, `recurring`, `spnot`, `sqadualed`, `sqadualedf`, `status`, `updatedAt`, `users`, `users_permissions_user`

#### NegopendmissionFiltersInput
Fields: `acts`, `and`, `ask`, `baseRate`, `createdAt`, `date`, `dates`, `descrip`, `filds`, `hearotMeyuchadot`, `howMany`, `id`, `isMonth`, `isOriginal`, `isRishon`, `location`, `name`, `noofhours`, `not`, `open_mission`, `or`, `ordern`, `pendm`, `perhour`, `proposedBy`, `publishedAt`, `shiftPattern`, `shiftsMax`, `shiftsMin`, `skills`, `status`, `tafkidims`, `total`, `updatedAt`, `users_permissions_user`, `vots`, `work_ways`

#### NegotiationFiltersInput
Fields: `and`, `arguments`, `clauses`, `createdAt`, `createdByEmail`, `creator`, `cuntries`, `currentRound`, `description`, `id`, `isLocal`, `issues`, `maxRounds`, `not`, `or`, `ownerExternalId`, `participants`, `positions`, `publishedAt`, `resolution`, `scaleMax`, `scaleMin`, `shareToken`, `sourceId`, `sourceMeta`, `sourceType`, `status`, `topic`, `updatedAt`, `visibility`

#### NoticeDismissalFiltersInput
Fields: `and`, `createdAt`, `id`, `not`, `noticeKey`, `or`, `until`, `updatedAt`, `users_permissions_user`

#### NoticePrefFiltersInput
Fields: `and`, `createdAt`, `id`, `lastSeenAt`, `milon`, `mutedProjects`, `not`, `or`, `updatedAt`, `users_permissions_user`

#### OpenMashaabimFiltersInput
Fields: `and`, `archiveEffectiveFrom`, `archive_decisions`, `archived`, `askms`, `backfill`, `createdAt`, `cycleSize`, `declinedsps`, `descrip`, `dormancyDays`, `easy`, `entryCurrency`, `entryRate`, `extractedKey`, `haamadapruvs`, `haamadas`, `hm`, `howMeny`, `id`, `isMust`, `isYesod`, `kindOf`, `lifecycle`, `linkto`, `locale`, `localizations`, `location`, `maagad`, `maap`, `mashaabim`, `match_suggestions`, `name`, `nego_mashes`, `not`, `or`, `partofs`, `pmash`, `price`, `project`, `publishedAt`, `ratson`, `ratson_proposal`, `recurring`, `rikmashes`, `source`, `splited`, `spnot`, `sps`, `sqadualed`, `sqadualedf`, `stipend_program`, `timegrama`, `updatedAt`, `users`

#### OpenMissionFiltersInput
Fields: `acts`, `and`, `archiveEffectiveFrom`, `archive_decisions`, `archived`, `asks`, `backfill`, `baseRate`, `createdAt`, `dates`, `declined`, `descrip`, `dormancyDays`, `entryCurrency`, `entryRate`, `extractedKey`, `hatzaas`, `hearotMeyuchadot`, `howMeny`, `id`, `isMust`, `isRishon`, `isYesod`, `isglobal`, `iskvua`, `isshift`, `lifecycle`, `locale`, `localizations`, `location`, `maagad`, `match_suggestions`, `mesimabetahaliches`, `mission`, `name`, `negopendmissions`, `noofhours`, `not`, `or`, `partofs`, `pendm`, `perhour`, `pledges`, `privatlinks`, `project`, `publicklinks`, `publishedAt`, `ratson`, `ratson_proposals`, `rishon`, `rishonves`, `skills`, `source`, `sqadualed`, `stipendCostShare`, `stipendFunder`, `stipendMode`, `stipendRate`, `stipend_pledges`, `tafkidims`, `timegrama`, `updatedAt`, `users`, `usersNotRelevant`, `vallues`, `work_ways`

#### OpportunityFiltersInput
Fields: `agentName`, `and`, `budgetMax`, `budgetMin`, `canonicalUrl`, `compensation`, `contactPolicy`, `contentHash`, `contentKey`, `convertedTo`, `createdAt`, `currency`, `expiresAt`, `feedback`, `feedbackAt`, `fitAt`, `fitReasons`, `fitScore`, `id`, `importedBy`, `kind`, `locationText`, `not`, `or`, `project`, `reasonLang`, `reasonText`, `remote`, `seenAt`, `skillWords`, `source`, `sourceName`, `sourceRef`, `sourceUrl`, `status`, `summary`, `title`, `trust`, `updatedAt`, `urlKey`, `visibility`

#### OrderFiltersInput
Fields: `acts`, `and`, `archived`, `buyerEmail`, `buyerName`, `buyerPhone`, `buyer_user`, `createdAt`, `currencyCode`, `customerRef`, `deliveryAddress`, `deliveryPreference`, `displayNumber`, `expiresAt`, `externalId`, `fulfilledAt`, `fulfillmentPending`, `holder`, `id`, `leads`, `lines`, `locale`, `not`, `note`, `or`, `oversold`, `paidAt`, `paymentMethod`, `paymentRef`, `project`, `publicTokenHash`, `ref`, `requestedDate`, `sales`, `sheirutpends`, `shippedAt`, `shipping`, `source`, `status`, `stockMoves`, `total`, `updatedAt`

#### OrderLineFiltersInput
Fields: `and`, `createdAt`, `currencyCode`, `discount`, `id`, `imageUrlSnapshot`, `lineTotal`, `listPrice`, `matanot`, `nameSnapshot`, `not`, `note`, `optionLabelSnapshot`, `or`, `order`, `position`, `promotion`, `quantity`, `skuSnapshot`, `unitPrice`, `updatedAt`, `variant`

#### OutreachFiltersInput
Fields: `and`, `createdAt`, `from`, `id`, `inviteResult`, `kind`, `not`, `note`, `noteByAi`, `openMashaabimIds`, `openMissionIds`, `or`, `project`, `respondedAt`, `sentAt`, `status`, `to`, `updatedAt`

#### PartofFiltersInput
Fields: `acts`, `and`, `askms`, `asks`, `createdAt`, `default`, `finiapruvals`, `forums`, `id`, `maaps`, `mashabetahaliches`, `matanot`, `matanot_recipe_missions`, `matanots`, `mesimabetahaliches`, `not`, `open_mashaabims`, `open_missions`, `or`, `pendms`, `pmashes`, `ratson`, `sheirut_fulfillments`, `updatedAt`

#### PendmFiltersInput
Fields: `acts`, `and`, `archived`, `baseRate`, `createdAt`, `dates`, `descrip`, `diun`, `dormancyDays`, `entryCurrency`, `entryRate`, `forums`, `hearotMeyuchadot`, `howMeny`, `id`, `isLast`, `isMust`, `isYesod`, `isglobal`, `iskvua`, `isshift`, `location`, `matanot_recipe_missions`, `mission`, `name`, `nego`, `negopendmissions`, `noofhours`, `not`, `open_mission`, `or`, `partofs`, `pendingInvites`, `perhour`, `privatlinks`, `project`, `publicklinks`, `publishedAt`, `rishon`, `rishonves`, `skills`, `sqadualed`, `stipendCostShare`, `stipendFunder`, `stipendMode`, `stipendRate`, `tafkidims`, `timegrama`, `updatedAt`, `users`, `vallues`, `work_ways`

#### PgishaFiltersInput
Fields: `and`, `archived`, `available`, `createdAt`, `desc`, `forum`, `guests`, `id`, `isLive`, `locale`, `localizations`, `meeting`, `meetingStartedAt`, `name`, `not`, `or`, `pendingStart`, `pgishauserpends`, `pgishausers`, `publishedAt`, `set`, `startRequestedAt`, `startRequestedBy`, `startedBy`, `updatedAt`, `videoLink`

#### PgishauserFiltersInput
Fields: `and`, `available`, `availableUntil`, `createdAt`, `id`, `not`, `or`, `pgishas`, `publishedAt`, `readyForStart`, `uid`, `updatedAt`, `users_permissions_user`

#### PgishauserpendFiltersInput
Fields: `and`, `approved`, `archived`, `createdAt`, `id`, `not`, `or`, `pgisha`, `updatedAt`, `users_permissions_user`

#### PledgeFiltersInput
Fields: `amount`, `and`, `createdAt`, `donors`, `expiry`, `id`, `matbea`, `not`, `open_missions`, `or`, `project`, `publishedAt`, `status`, `updatedAt`

#### PluginFiltersInput
Fields: `and`, `createdAt`, `decision`, `description`, `door`, `icon`, `id`, `key`, `name`, `not`, `or`, `page`, `registeredBy`, `source`, `state`, `stateChangedAt`, `updatedAt`

#### PluginInstallFiltersInput
Fields: `and`, `changedAt`, `createdAt`, `decision`, `grantedScopes`, `id`, `installedBy`, `manifest`, `not`, `or`, `pluginKey`, `project`, `settings`, `state`, `updatedAt`

#### PluginRecordFiltersInput
Fields: `and`, `createdAt`, `data`, `id`, `kind`, `not`, `or`, `pluginKey`, `project`, `recordId`, `updatedAt`, `updatedByUser`

#### PmashFiltersInput
Fields: `and`, `archived`, `as_project`, `askm`, `backfill`, `createdAt`, `cycleSize`, `descrip`, `diun`, `dormancyDays`, `easy`, `entryCurrency`, `entryRate`, `forums`, `hm`, `id`, `isMaap`, `isMust`, `isSelfProposal`, `isYesod`, `kindOf`, `linkto`, `location`, `maap`, `mashaabim`, `mashabetahaliches`, `matanot_recipe_resources`, `name`, `nego_mashes`, `negom`, `not`, `open_mashaabim`, `or`, `partofs`, `pendingInvites`, `price`, `project`, `publishedAt`, `recurring`, `selfProposalUser`, `sheirut_fulfillments`, `spnot`, `sqadualed`, `sqadualedf`, `timegrama`, `updatedAt`, `users`

#### PositionFiltersInput
Fields: `aiMeta`, `and`, `arguments`, `author`, `authorEmail`, `authorExternalId`, `authorType`, `clauses`, `createdAt`, `description`, `heading`, `id`, `intensity`, `isAnchor`, `kind`, `location`, `negotiation`, `not`, `or`, `order`, `pole`, `publishedAt`, `relativePlacement`, `selfPlacement`, `tags`, `updatedAt`, `voters`, `votes`

#### PricePointFiltersInput
Fields: `and`, `createdAt`, `from`, `id`, `matanot`, `not`, `or`, `price`, `promotion`, `source`, `to`, `updatedAt`, `variant`

#### ProductOptionFiltersInput
Fields: `active`, `and`, `archived`, `createdAt`, `id`, `key`, `locale`, `localizations`, `name`, `not`, `or`, `position`, `project`, `updatedAt`, `values`

#### ProductVariantFiltersInput
Fields: `active`, `and`, `axisKey`, `barcode`, `compareAtPrice`, `createdAt`, `externalKey`, `id`, `matanot`, `matanot_recipe_resources`, `name`, `not`, `optionValues`, `or`, `position`, `price`, `project`, `quant`, `sales`, `sku`, `unlimited`, `updatedAt`, `weightGrams`

#### ProjectFiltersInput
Fields: `acts`, `addHoursManualy`, `and`, `api_keys`, `askms`, `askms_as`, `asks`, `askwants`, `assistant_sessions`, `city`, `codeLicense`, `codeLicenseOpenYears`, `codeLicenseSince`, `countries`, `coverOpening`, `createdAt`, `currencyCode`, `deals`, `decisions`, `deffinitions`, `descripFor`, `discordlink`, `dormancyDays`, `drivelink`, `fblink`, `finiapruvals`, `finnishedM72HForDecline`, `finnishedMAllApruve`, `finnished_missions`, `formerSlugs`, `forums`, `githublink`, `haamadapruvs`, `haamadas`, `halukas`, `halukas_recive`, `id`, `isMachzikim`, `isMachzikimPublik`, `isOt`, `isPlatform`, `joinPolicy`, `leadSettings`, `leads`, `linkToWebsite`, `locale`, `localizations`, `location`, `look`, `maaps`, `machshirs`, `mashaabims`, `mashabetahaliches`, `mashabetahaliches_owned`, `matanotofs`, `mesimabetahaliches`, `missions`, `nameKind`, `newMeMissionOuto72ho`, `newOpenMissionAllApruve`, `newOpenMotoAfter72hoursWithnono`, `newmeOpenAllapruve`, `not`, `open_mashaabims`, `open_missions`, `opportunities`, `or`, `outreaches`, `pendms`, `pledges`, `pmashes`, `pmashes_as`, `projectName`, `project_plan_boards`, `project_repos`, `promoPolicy`, `promotions`, `publicDescription`, `publishedAt`, `ratson_proposals`, `ratsons_offered`, `resource_bookings`, `restime`, `rikma_events`, `rikmashes`, `rikmashes_owned`, `sales`, `sales_source`, `sheirutpends`, `sheiruts`, `sheiruts_sourced`, `shiftCloseOffsetHours`, `shiftCycleDays`, `shiftDraftWindowHours`, `shift_plans`, `shipping`, `site_share_contributions`, `slug`, `space_docs`, `spirit`, `splitRule`, `sps`, `stakes_held`, `stakes_hosted`, `stipendDefaultCostShare`, `stipendDefaultRate`, `stipendPolicy`, `stipend_payments`, `stipend_pledges`, `stipend_programs`, `supportPage`, `tafkidims`, `timeToP`, `timerOnlyTOrAlsoManuallyF`, `timers`, `tosplits`, `totalinyearone`, `totalinyearsec`, `totalmaxyearone`, `totalmaxyearsec`, `totalminyearone`, `totalminyearsec`, `twiterlink`, `updatedAt`, `user_1s`, `usersOfP`, `vallues`, `watsapplink`, `welcom_tops`, `work_ways`, `zohars`

#### ProjectPlanBoardFiltersInput
Fields: `ai_meta`, `and`, `createdAt`, `creator`, `descrip`, `expandedAt`, `forums`, `id`, `items`, `not`, `or`, `order`, `origin`, `project`, `publishedAt`, `rationale`, `revisionNote`, `sourceText`, `status`, `title`, `updatedAt`

#### ProjectPlanItemFiltersInput
Fields: `and`, `board`, `createdAt`, `createdRef`, `descrip`, `existingRef`, `id`, `imp`, `kind`, `name`, `not`, `or`, `order`, `publishedAt`, `spec`, `status`, `updatedAt`

#### ProjectRepoFiltersInput
Fields: `and`, `connectedBy`, `createdAt`, `defaultBranch`, `id`, `installationId`, `isPrivate`, `license`, `name`, `not`, `or`, `owner`, `project`, `provider`, `repoId`, `status`, `updatedAt`

#### PromotionFiltersInput
Fields: `and`, `capOrders`, `capUnits`, `code`, `createdAt`, `currencyCode`, `decision`, `endedReason`, `endsAt`, `id`, `kind`, `name`, `not`, `or`, `order_lines`, `pausedAt`, `pausedBy`, `perOrderMax`, `project`, `proposedBy`, `rule`, `sales`, `scope`, `startsAt`, `stats`, `status`, `updatedAt`, `usedOrders`, `usedUnits`

#### ProviderProfileFiltersInput
Fields: `ai_meta`, `and`, `archived`, `avg_rating`, `bio_raw`, `createdAt`, `display_name`, `id`, `lat`, `lng`, `location`, `not`, `or`, `owner_id`, `owner_type`, `pinecone_id`, `publishedAt`, `radius_km`, `updatedAt`

#### RatsonFiltersInput
Fields: `access_mode`, `age_group`, `aggregation_opt_out`, `ai_meta`, `allowJoin`, `and`, `assistant_sessions`, `bounti`, `categories`, `chat_forum`, `claimed_at`, `consensusRule`, `createdAt`, `derivedComplexMatanot`, `desc`, `entryCurrency`, `entryRate`, `extracted_missions`, `extracted_resources`, `finnishDate`, `frequency`, `fulfilled`, `fulfillment_score`, `guestView`, `id`, `isOnline`, `joinDeadline`, `joinKind`, `language`, `last_matched_at`, `lat`, `link`, `lng`, `locale`, `localizations`, `location`, `location_hint`, `lockedAt`, `longDes`, `maagad`, `mashaabims`, `matanots`, `matanots_offered`, `maxJoiners`, `minJoiners`, `missions`, `name`, `not`, `offer_email_lock`, `offer_expires_at`, `offer_link_at`, `offer_recipient_hint`, `offered_by`, `offered_by_project`, `open_mashaabims`, `open_missions`, `or`, `partialConsensusFallback`, `pinecone_id`, `pricingTrack`, `process`, `publishedAt`, `radius`, `ratson_match_jobs`, `ratson_proposals`, `ratson_shares`, `restime`, `share_status`, `sheiruts`, `startDate`, `status_ratson`, `sub_category`, `terms_digest`, `totalbounti`, `updatedAt`, `users_permissions_users`, `vallues`, `votes`, `willingnessModel`

#### RatsonMatchJobFiltersInput
Fields: `and`, `createdAt`, `error`, `finished_at`, `id`, `mode`, `not`, `or`, `proposals_created`, `publishedAt`, `ratson`, `started_at`, `updatedAt`

#### RatsonProposalFiltersInput
Fields: `and`, `auto_generated`, `covered_missions`, `covered_resources`, `createdAt`, `entryCurrency`, `entryRate`, `final_breakdown`, `forum`, `hidden_by_wisher`, `id`, `kind`, `matanot`, `matbea`, `match_score`, `negos`, `not`, `open_mashaabims`, `open_mission`, `or`, `pricingTrack`, `project`, `proposer_users`, `publishedAt`, `ratson`, `ratson_willingness_entry`, `sheirutpends`, `status_proposal`, `timegrama`, `tosplits`, `total_price`, `updatedAt`, `votes`

#### RatsonShareFiltersInput
Fields: `and`, `createdAt`, `halukas`, `id`, `joinedAt`, `leftAt`, `matbea`, `maxContribution`, `not`, `notificationsOn`, `or`, `publishedAt`, `ratson`, `role`, `signedVersion`, `status_share`, `updatedAt`, `users_permissions_user`

#### ResourceBookingFiltersInput
Fields: `and`, `cancelReason`, `consumer_user`, `createdAt`, `end`, `holdExpiresAt`, `id`, `maap`, `mashaabim`, `mashabetahalich`, `not`, `note`, `open_mashaabim`, `or`, `owner`, `project`, `quantity`, `rikmash`, `sheirut`, `source`, `sp`, `start`, `status`, `updatedAt`

#### RichtextFiltersInput
Fields: `and`, `bg`, `createdAt`, `desc`, `id`, `locale`, `localizations`, `not`, `or`, `updatedAt`

#### RikmaEventFiltersInput
Fields: `afterUrl`, `agenda`, `and`, `audience`, `consentText`, `createdAt`, `createdByUser`, `decision`, `description`, `faq`, `form`, `hosts`, `id`, `kind`, `lang`, `lifecycle`, `not`, `or`, `outcomes`, `project`, `publishedOn`, `registrations`, `sessions`, `slug`, `status`, `tagline`, `title`, `updatedAt`

#### RikmaStakeFiltersInput
Fields: `and`, `createdAt`, `decision`, `endedAt`, `host`, `id`, `not`, `or`, `partner`, `publishedAt`, `startedAt`, `status`, `updatedAt`

#### RikmashFiltersInput
Fields: `agprice`, `and`, `createdAt`, `cyclesCount`, `deliveries`, `firstDeliveryAt`, `haamadas`, `hm`, `id`, `isMust`, `isYesod`, `kindOf`, `lastDeliveryAt`, `maaps`, `mashabetahalich`, `name`, `not`, `open_mashaabim`, `or`, `owner_project`, `price`, `project`, `publishedAt`, `quantityDelivered`, `sp`, `spnot`, `sqadualed`, `sqadualef`, `summary`, `total`, `updatedAt`, `users_permissions_user`

#### RosterPeriodFiltersInput
Fields: `and`, `assignments`, `closedAt`, `closesAt`, `createdAt`, `draftedAt`, `end`, `holes`, `id`, `not`, `or`, `periodKey`, `project`, `quotaSnapshot`, `seed`, `shift_plan`, `shifts`, `start`, `state`, `timegrama`, `updatedAt`

#### SaleFiltersInput
Fields: `and`, `confirmedBy`, `createdAt`, `customer`, `customerAmount`, `customerRef`, `customerReportedAt`, `cycleEnd`, `cycleStart`, `date`, `decision`, `entryCurrency`, `entryRate`, `externalId`, `finishDate`, `holderDecidedAt`, `holderStatus`, `id`, `in`, `isDonation`, `isMonterActive`, `isSiteShareIncome`, `isStakeIncome`, `listPrice`, `matanot`, `monters`, `not`, `note`, `or`, `order`, `pending`, `product_variant`, `project`, `promotion`, `publishedAt`, `receivedConfirmedAt`, `recurring`, `recurringSales`, `recurringSource`, `reporter`, `sheiruts`, `source`, `source_project`, `splited`, `startDate`, `tosplits`, `unit`, `updatedAt`, `users_permissions_user`

#### SealedEnvelopeFiltersInput
Fields: `and`, `createdAt`, `envelopeId`, `id`, `not`, `or`, `payload`, `spaceId`, `ts`, `updatedAt`

#### SeederFiltersInput
Fields: `and`, `createdAt`, `finnish`, `id`, `mesimabetahalich`, `not`, `or`, `publishedAt`, `start`, `updatedAt`

#### SheirutFiltersInput
Fields: `and`, `archived`, `askwants`, `categories`, `createdAt`, `descrip`, `entryCurrency`, `entryRate`, `equaliSplited`, `finnishDate`, `forums`, `halukas`, `iCanGetMonay`, `iGotIt`, `iGotMoney`, `iTransferMoney`, `iTransferedTo`, `id`, `isApruved`, `isItOnlyOneInProject`, `isSiteShareIncome`, `locale`, `localizations`, `matanot`, `moneyTransfered`, `monters`, `name`, `not`, `oneTime`, `or`, `price`, `pricingTrack`, `productExepted`, `project`, `quant`, `receipt_decisions`, `sales`, `sheirut_fulfillments`, `sheirutpend`, `site_share_contributions`, `source_project`, `source_proposals`, `source_tosplit`, `startDate`, `total`, `updatedAt`, `users_permissions_users`, `wants`, `weFinnish`

#### SheirutFulfillmentFiltersInput
Fields: `agreedPrice`, `and`, `atCostEntries`, `cmdm`, `consumedMissionHours`, `consumedOpenMU`, `createdAt`, `createdMaaps`, `createdMissions`, `createdPmashes`, `id`, `maagad_offer`, `matanot`, `not`, `or`, `participants`, `process`, `publishedAt`, `quantity`, `sheirut`, `status_process`, `updatedAt`

#### SheirutnegoFiltersInput
Fields: `and`, `createdAt`, `finnishDate`, `id`, `isOriginal`, `not`, `or`, `price`, `publishedAt`, `quant`, `sheirutpend`, `startDate`, `updatedAt`, `users_permissions_user`, `vots`

#### SheirutpendFiltersInput
Fields: `and`, `appruved`, `archived`, `buyerEmail`, `buyerName`, `buyerPhone`, `conditional`, `createdAt`, `departure_bom`, `finnishDate`, `forum`, `id`, `locale`, `localizations`, `maagad_offer`, `matanots`, `not`, `or`, `order`, `price`, `project`, `quant`, `ratson_proposal`, `sheirut`, `sheirutnegos`, `source`, `startDate`, `timegrama`, `total`, `updatedAt`, `users_permissions_user`, `votes`, `vots`

#### ShiftAssignmentFiltersInput
Fields: `and`, `coveredFor`, `createdAt`, `id`, `mesimabetahalich`, `not`, `or`, `project`, `rank`, `reason`, `releaseReason`, `releasedAt`, `roster_period`, `shift`, `shift_plan`, `source`, `state`, `timer`, `updatedAt`, `users_permissions_user`

#### ShiftAvailabilityFiltersInput
Fields: `and`, `createdAt`, `declKey`, `declaredAt`, `id`, `not`, `note`, `or`, `prefRank`, `project`, `shift`, `shift_plan`, `stance`, `updatedAt`, `users_permissions_user`

#### ShiftFiltersInput
Fields: `and`, `assignments`, `availabilities`, `createdAt`, `end`, `id`, `need`, `not`, `note`, `or`, `project`, `roster_period`, `shift_plan`, `slotKey`, `start`, `state`, `tafkidim`, `updatedAt`

#### ShiftPlanFiltersInput
Fields: `and`, `archived`, `balanceCache`, `carryDecay`, `closeOffsetHours`, `createdAt`, `cycleDays`, `declareOpenDays`, `draftWindowHours`, `fairness`, `horizonDays`, `id`, `lifecycle`, `maxBackups`, `minRestHours`, `mission`, `name`, `not`, `open_mission`, `or`, `pattern`, `pendm`, `project`, `roster_periods`, `shifts`, `status`, `timezone`, `updatedAt`

#### SidurFiltersInput
Fields: `and`, `createdAt`, `id`, `lemi`, `not`, `or`, `publishedAt`, `updatedAt`

#### SiteReportFiltersInput
Fields: `and`, `context`, `contextUntil`, `createdAt`, `description`, `id`, `lang`, `not`, `or`, `page`, `publishedAt`, `status`, `type`, `updatedAt`, `userEmail`, `userId`, `userName`

#### SiteShareContributionFiltersInput
Fields: `amount`, `and`, `basisAmount`, `createdAt`, `des_status`, `direction`, `haluka`, `id`, `matbea`, `not`, `or`, `project`, `proposedAmount`, `publishedAt`, `reason`, `recive_project`, `sheirut`, `tosplit`, `updatedAt`, `users_permissions_user`

#### SkillFiltersInput
Fields: `and`, `createdAt`, `descrip`, `id`, `locale`, `localizations`, `missions`, `negopendmissions`, `not`, `open_missions`, `or`, `pendms`, `publishedAt`, `skillName`, `tafkidims`, `updatedAt`, `users`

#### SolutionFiltersInput
Fields: `and`, `createdAt`, `deas`, `id`, `not`, `or`, `publishedAt`, `updatedAt`

#### SpFiltersInput
Fields: `and`, `archived`, `askms`, `availability`, `capacity`, `createdAt`, `declinedm`, `descrip`, `fdate`, `granularity`, `id`, `kindOf`, `leadTimeHours`, `linkto`, `locale`, `localizations`, `location`, `maaps`, `mashaabim`, `matanot`, `mode`, `myp`, `name`, `not`, `offerScope`, `openask`, `or`, `panui`, `price`, `project`, `publishedAt`, `resource_bookings`, `rikmash`, `sdate`, `splited`, `spnot`, `unit`, `updatedAt`, `users_permissions_user`, `yat`

#### SpaceDocFiltersInput
Fields: `and`, `archived`, `body`, `createdAt`, `fileName`, `folder`, `id`, `kind`, `mime`, `name`, `not`, `note`, `or`, `project`, `sha256`, `showTo`, `size`, `storageKey`, `tafkidim`, `updatedAt`, `uploadedBy`, `url`

#### StipendPaymentFiltersInput
Fields: `amount`, `and`, `confirmedAt`, `confirmedBy`, `costShare`, `createdAt`, `cycleEnd`, `cycleStart`, `entryCurrency`, `entryRate`, `equityCredit`, `equityDebit`, `equityMultiplier`, `funder`, `haluka`, `hours`, `id`, `matbea`, `mode`, `not`, `note`, `or`, `project`, `publishedAt`, `recipient`, `repaid`, `status`, `stipendRate`, `stipend_pledge`, `stipend_program`, `timegrama`, `updatedAt`

#### StipendPledgeFiltersInput
Fields: `and`, `costShare`, `createdAt`, `cycleSize`, `decision`, `descrip`, `end`, `entryCurrency`, `entryRate`, `equityMultiplier`, `funder`, `id`, `initiatedBy`, `lastSettledAt`, `mashabetahalich`, `matbea`, `mesimabetahaliches`, `mode`, `monthlyCap`, `not`, `noticeCycles`, `open_missions`, `or`, `paidTotal`, `project`, `proposedBy`, `publishedAt`, `recipient`, `recourse`, `revenueTrigger`, `scope`, `start`, `status`, `stipendRate`, `stipend_payments`, `stipend_program`, `totalCap`, `updatedAt`

#### StipendProgramFiltersInput
Fields: `and`, `costShare`, `createdAt`, `decision`, `descrip`, `end`, `entryCurrency`, `entryRate`, `equityMultiplier`, `funder`, `id`, `matbea`, `mode`, `monthlyCap`, `name`, `not`, `open_mashaabims`, `or`, `project`, `proposedBy`, `publishedAt`, `revenueTrigger`, `scope`, `seekingFunder`, `spent`, `start`, `status`, `stipendRate`, `stipend_payments`, `stipend_pledges`, `totalCap`, `updatedAt`

#### TafkidimFiltersInput
Fields: `acts`, `and`, `createdAt`, `descrip`, `finnished_missions`, `id`, `locale`, `localizations`, `mesimabetahaliches`, `missions`, `negopendmissions`, `not`, `open_missions`, `or`, `pendms`, `projects`, `publishedAt`, `roleDescription`, `skills`, `updatedAt`, `users_permissions_users`

#### TextTranslationFiltersInput
Fields: `and`, `createdAt`, `engine`, `firstSeenOn`, `hash`, `hits`, `id`, `key`, `mode`, `model`, `not`, `or`, `quality`, `source`, `srcLang`, `text`, `tgtLang`, `updatedAt`

#### TikunolamFiltersInput
Fields: `amort`, `amortf`, `amorth`, `amorts`, `amortt`, `and`, `createdAt`, `email`, `id`, `locale`, `localizations`, `more`, `name`, `not`, `notes`, `or`, `publishedAt`, `updatedAt`

#### TimegramaFiltersInput
Fields: `act`, `actt`, `and`, `ask`, `askm`, `askwant`, `createdAt`, `date`, `decision`, `done`, `finiapruval`, `haluka`, `id`, `maap`, `mashabetahalich`, `matanot`, `matanotpend`, `mesimabetahalich`, `not`, `open_mashaabim`, `open_mission`, `or`, `pendm`, `pmash`, `ratson_proposal`, `roster_period`, `sheirutpend`, `stipend_payment`, `timer`, `tosplit`, `updatedAt`, `whatami`

#### TimerFiltersInput
Fields: `activeMesimabetahalich`, `acts`, `and`, `appruved`, `createdAt`, `finiapruvals`, `finnish`, `forApruve`, `id`, `isActive`, `locale`, `localizations`, `mashabetahalich`, `mesimabetahalich`, `not`, `or`, `project`, `rate`, `saveLinks`, `saveText`, `saved`, `start`, `timegrama`, `timers`, `totalHours`, `updatedAt`, `users_permissions_user`, `votes`

#### TosplitFiltersInput
Fields: `and`, `closesAt`, `cover`, `createdAt`, `finished`, `halukas`, `hervachti`, `id`, `locale`, `localizations`, `name`, `not`, `or`, `planState`, `prectentage`, `project`, `publishedAt`, `ratson_proposal`, `sales`, `sheiruts`, `siteShareHalukas`, `site_share_contributions`, `split_origin`, `timegrama`, `trigger`, `updatedAt`, `vots`, `whynow`

#### TranslateFiltersInput
Fields: `amort`, `amortf`, `amorth`, `amorts`, `amortt`, `and`, `createdAt`, `email`, `from`, `id`, `lang`, `name`, `not`, `notes`, `or`, `publishedAt`, `updatedAt`

#### UploadFileFiltersInput
Fields: `alternativeText`, `and`, `caption`, `createdAt`, `ext`, `folder`, `folderPath`, `formats`, `hash`, `height`, `id`, `mime`, `name`, `not`, `or`, `previewUrl`, `provider`, `provider_metadata`, `size`, `updatedAt`, `url`, `width`

#### UploadFolderFiltersInput
Fields: `and`, `children`, `createdAt`, `files`, `id`, `name`, `not`, `or`, `parent`, `path`, `pathId`, `updatedAt`

#### UserKeyFiltersInput
Fields: `addedAt`, `algo`, `and`, `createdAt`, `devicePubB64`, `id`, `label`, `not`, `or`, `payload`, `revokedAt`, `updatedAt`, `userId`

#### UsersPermissionsPermissionFiltersInput
Fields: `action`, `and`, `createdAt`, `id`, `not`, `or`, `role`, `updatedAt`

#### UsersPermissionsRoleFiltersInput
Fields: `and`, `createdAt`, `description`, `id`, `name`, `not`, `or`, `permissions`, `type`, `updatedAt`, `users`

#### UsersPermissionsUserFiltersInput
Fields: `acts`, `actsVali`, `and`, `api_keys`, `arr1`, `arrdate`, `askeds`, `askms`, `asks`, `askwants`, `assistant_sessions`, `autoTranslate`, `auto_created_via`, `availability_pref`, `bio`, `blocked`, `chezin`, `city`, `confirmationToken`, `confirmed`, `createdAt`, `cuntries`, `currency`, `cv_extracted_at`, `cv_extraction`, `deals`, `declarationAt`, `declarationLang`, `declarationVersion`, `declined`, `declinedByP`, `declinedm`, `device_token`, `discordlink`, `discovery_pref`, `email`, `fblink`, `filtertags`, `findableByAgents`, `finiapruvals`, `finnished_missions`, `forum_last_seens`, `frd`, `free_person`, `githubId`, `githubLinkedAt`, `githubLogin`, `githublink`, `haamadas`, `halukasend`, `halukasres`, `haskama`, `haskamac`, `haskamaz`, `hatzaas`, `hervachti`, `hidePresence`, `iGotMOneyForSheirut`, `id`, `isSigned`, `lang`, `lat`, `levManualAlready`, `lng`, `location`, `machshirs`, `mashaabims`, `mashabetahaliches`, `matanot_recipe_missions`, `matanot_recipe_resources`, `match_suggestions`, `mesimabetahaliches`, `messages`, `mission_offers`, `missions_i_can_do`, `moachManualAlready`, `nameArabic`, `nameCyrillic`, `nameHebrew`, `nameLatin`, `nego_mashes`, `negopendmissions`, `negotiations`, `negotiationsIparticipante`, `noMail`, `noMoachGuide`, `noOfHoursProject1`, `not`, `onboarding_status`, `onboarding_track`, `open_missions`, `opportunities`, `or`, `orders_held`, `outreach_received`, `outreach_sent`, `owned_matanots`, `password`, `pendms`, `pendmsforme`, `personal_project`, `pgishas`, `pgishasPendStrat`, `pgishauserpends`, `pgishausers`, `pledges`, `pmashes`, `positionsAuthor`, `preferCards`, `pricing_pref`, `profilManualAlready`, `project_plan_boards`, `projects_1s`, `provider`, `radius`, `ratson_proposals`, `ratson_shares`, `ratsons`, `ratsons_offered`, `resetPasswordToken`, `resource_bookings`, `rikmashes`, `rishonvesopen`, `role`, `sales`, `sales_as_customer`, `sales_reported`, `sheirutnegos`, `sheirutpends`, `sheiruts`, `sheiruts_iCanGetMonay`, `shekelsPerHoureProject1`, `site_share_contributions`, `skills`, `socketId`, `sphmin`, `sps`, `stipend_payments_funded`, `stipend_payments_received`, `stipend_pledges_funded`, `stipend_pledges_received`, `stipend_programs_funded`, `tafkidims`, `telegramId`, `timeForVid`, `timers`, `twiterlink`, `updatedAt`, `username`, `vallues`, `valueNoticeSeen`, `videoval`, `votes`, `wants`, `welcom_tops`, `work_ways`, `worldwideAt`, `worldwideLang`, `worldwideVersion`, `zohars`

#### VallueFiltersInput
Fields: `and`, `createdAt`, `decisions`, `decisionsles`, `descrip`, `id`, `locale`, `localizations`, `not`, `open_missions`, `or`, `pendms`, `projects`, `publishedAt`, `ratsons`, `updatedAt`, `users`, `valueName`

#### VoteFiltersInput
Fields: `and`, `createdAt`, `deas`, `decision`, `hazbaah`, `id`, `item_idx`, `item_kind`, `matanotpend`, `nego`, `not`, `ok`, `or`, `order`, `ratson`, `ratson_proposal`, `sheirut`, `sheirutpend`, `timer`, `updatedAt`, `users_permissions_user`, `what`, `why`

#### WantFiltersInput
Fields: `amountalready`, `and`, `appruved`, `archived`, `createdAt`, `finnish`, `halukas`, `id`, `locale`, `localizations`, `monters`, `not`, `or`, `sheirut`, `starte`, `updatedAt`, `users_permissions_user`

#### WelcomTopFiltersInput
Fields: `and`, `clicked`, `createdAt`, `id`, `not`, `or`, `project`, `publishedAt`, `updatedAt`, `users_permissions_user`

#### WorkWayFiltersInput
Fields: `and`, `createdAt`, `id`, `locale`, `localizations`, `missions`, `negopendmissions`, `not`, `open_missions`, `or`, `pendms`, `projects`, `publishedAt`, `updatedAt`, `users`, `workWayName`

#### YatFiltersInput
Fields: `and`, `createdAt`, `id`, `modes`, `name`, `not`, `or`, `publishedAt`, `sps`, `updatedAt`

#### ZoharFiltersInput
Fields: `allSubmited`, `and`, `createdAt`, `done`, `id`, `mesimabetahalich`, `not`, `or`, `project`, `publishedAt`, `updatedAt`, `users_permissions_user`, `weekSt`

</details>

---

## 📦 Entity Response Types (567)

Wrapper types for GraphQL responses.

<details>
<summary>Click to expand all 567 response types</summary>

- **ActEntity**: `attributes: Maybe<Act>`, `id: Maybe<Scalars['ID']['output']>`
- **ActEntityResponse**: `data: Maybe<ActEntity>`
- **ActEntityResponseCollection**: `data: Array<ActEntity>`, `meta: ResponseCollectionMeta`
- **ActRelationResponseCollection**: `data: Array<ActEntity>`
- **ActtEntity**: `attributes: Maybe<Actt>`, `id: Maybe<Scalars['ID']['output']>`
- **ActtEntityResponse**: `data: Maybe<ActtEntity>`
- **ActtEntityResponseCollection**: `data: Array<ActtEntity>`, `meta: ResponseCollectionMeta`
- **AiKeyEntity**: `attributes: Maybe<AiKey>`, `id: Maybe<Scalars['ID']['output']>`
- **AiKeyEntityResponse**: `data: Maybe<AiKeyEntity>`
- **AiKeyEntityResponseCollection**: `data: Array<AiKeyEntity>`, `meta: ResponseCollectionMeta`
- **AmanaAnswerEntity**: `attributes: Maybe<AmanaAnswer>`, `id: Maybe<Scalars['ID']['output']>`
- **AmanaAnswerEntityResponse**: `data: Maybe<AmanaAnswerEntity>`
- **AmanaAnswerEntityResponseCollection**: `data: Array<AmanaAnswerEntity>`, `meta: ResponseCollectionMeta`
- **AmanaIntentionEntity**: `attributes: Maybe<AmanaIntention>`, `id: Maybe<Scalars['ID']['output']>`
- **AmanaIntentionEntityResponse**: `data: Maybe<AmanaIntentionEntity>`
- **AmanaIntentionEntityResponseCollection**: `data: Array<AmanaIntentionEntity>`, `meta: ResponseCollectionMeta`
- **AmanaIntentionRelationResponseCollection**: `data: Array<AmanaIntentionEntity>`
- **AmanaProposalEntity**: `attributes: Maybe<AmanaProposal>`, `id: Maybe<Scalars['ID']['output']>`
- **AmanaProposalEntityResponse**: `data: Maybe<AmanaProposalEntity>`
- **AmanaProposalEntityResponseCollection**: `data: Array<AmanaProposalEntity>`, `meta: ResponseCollectionMeta`
- **AmanaSayingEntity**: `attributes: Maybe<AmanaSaying>`, `id: Maybe<Scalars['ID']['output']>`
- **AmanaSayingEntityResponse**: `data: Maybe<AmanaSayingEntity>`
- **AmanaSayingEntityResponseCollection**: `data: Array<AmanaSayingEntity>`, `meta: ResponseCollectionMeta`
- **AmanaSignatureEntity**: `attributes: Maybe<AmanaSignature>`, `id: Maybe<Scalars['ID']['output']>`
- **AmanaSignatureEntityResponse**: `data: Maybe<AmanaSignatureEntity>`
- **AmanaSignatureEntityResponseCollection**: `data: Array<AmanaSignatureEntity>`, `meta: ResponseCollectionMeta`
- **AmanaTextEntity**: `attributes: Maybe<AmanaText>`, `id: Maybe<Scalars['ID']['output']>`
- **AmanaTextEntityResponse**: `data: Maybe<AmanaTextEntity>`
- **AmanaTextEntityResponseCollection**: `data: Array<AmanaTextEntity>`, `meta: ResponseCollectionMeta`
- **AmanaVersionEntity**: `attributes: Maybe<AmanaVersion>`, `id: Maybe<Scalars['ID']['output']>`
- **AmanaVersionEntityResponse**: `data: Maybe<AmanaVersionEntity>`
- **AmanaVersionEntityResponseCollection**: `data: Array<AmanaVersionEntity>`, `meta: ResponseCollectionMeta`
- **ApiKeyEntity**: `attributes: Maybe<ApiKey>`, `id: Maybe<Scalars['ID']['output']>`
- **ApiKeyEntityResponse**: `data: Maybe<ApiKeyEntity>`
- **ApiKeyEntityResponseCollection**: `data: Array<ApiKeyEntity>`, `meta: ResponseCollectionMeta`
- **ApiKeyRelationResponseCollection**: `data: Array<ApiKeyEntity>`
- **ArgumentEntity**: `attributes: Maybe<Argument>`, `id: Maybe<Scalars['ID']['output']>`
- **ArgumentEntityResponse**: `data: Maybe<ArgumentEntity>`
- **ArgumentEntityResponseCollection**: `data: Array<ArgumentEntity>`, `meta: ResponseCollectionMeta`
- **ArgumentRelationResponseCollection**: `data: Array<ArgumentEntity>`
- **AskEntity**: `attributes: Maybe<Ask>`, `id: Maybe<Scalars['ID']['output']>`
- **AskEntityResponse**: `data: Maybe<AskEntity>`
- **AskEntityResponseCollection**: `data: Array<AskEntity>`, `meta: ResponseCollectionMeta`
- **AskRelationResponseCollection**: `data: Array<AskEntity>`
- **AskmEntity**: `attributes: Maybe<Askm>`, `id: Maybe<Scalars['ID']['output']>`
- **AskmEntityResponse**: `data: Maybe<AskmEntity>`
- **AskmEntityResponseCollection**: `data: Array<AskmEntity>`, `meta: ResponseCollectionMeta`
- **AskmRelationResponseCollection**: `data: Array<AskmEntity>`
- **AskwantEntity**: `attributes: Maybe<Askwant>`, `id: Maybe<Scalars['ID']['output']>`
- **AskwantEntityResponse**: `data: Maybe<AskwantEntity>`
- **AskwantEntityResponseCollection**: `data: Array<AskwantEntity>`, `meta: ResponseCollectionMeta`
- **AskwantRelationResponseCollection**: `data: Array<AskwantEntity>`
- **AssistantSessionEntity**: `attributes: Maybe<AssistantSession>`, `id: Maybe<Scalars['ID']['output']>`
- **AssistantSessionEntityResponse**: `data: Maybe<AssistantSessionEntity>`
- **AssistantSessionEntityResponseCollection**: `data: Array<AssistantSessionEntity>`, `meta: ResponseCollectionMeta`
- **AssistantSessionRelationResponseCollection**: `data: Array<AssistantSessionEntity>`
- **BakashaEntity**: `attributes: Maybe<Bakasha>`, `id: Maybe<Scalars['ID']['output']>`
- **BakashaEntityResponse**: `data: Maybe<BakashaEntity>`
- **BakashaEntityResponseCollection**: `data: Array<BakashaEntity>`, `meta: ResponseCollectionMeta`
- **BakashaRelationResponseCollection**: `data: Array<BakashaEntity>`
- **CategoryEntity**: `attributes: Maybe<Category>`, `id: Maybe<Scalars['ID']['output']>`
- **CategoryEntityResponse**: `data: Maybe<CategoryEntity>`
- **CategoryEntityResponseCollection**: `data: Array<CategoryEntity>`, `meta: ResponseCollectionMeta`
- **CategoryRelationResponseCollection**: `data: Array<CategoryEntity>`
- **ChezinEntity**: `attributes: Maybe<Chezin>`, `id: Maybe<Scalars['ID']['output']>`
- **ChezinEntityResponse**: `data: Maybe<ChezinEntity>`
- **ChezinEntityResponseCollection**: `data: Array<ChezinEntity>`, `meta: ResponseCollectionMeta`
- **ChezinRelationResponseCollection**: `data: Array<ChezinEntity>`
- **ClauseEntity**: `attributes: Maybe<Clause>`, `id: Maybe<Scalars['ID']['output']>`
- **ClauseEntityResponse**: `data: Maybe<ClauseEntity>`
- **ClauseEntityResponseCollection**: `data: Array<ClauseEntity>`, `meta: ResponseCollectionMeta`
- **ClauseRelationResponseCollection**: `data: Array<ClauseEntity>`
- **ConsentEventEntity**: `attributes: Maybe<ConsentEvent>`, `id: Maybe<Scalars['ID']['output']>`
- **ConsentEventEntityResponse**: `data: Maybe<ConsentEventEntity>`
- **ConsentEventEntityResponseCollection**: `data: Array<ConsentEventEntity>`, `meta: ResponseCollectionMeta`
- **ContentReportEntity**: `attributes: Maybe<ContentReport>`, `id: Maybe<Scalars['ID']['output']>`
- **ContentReportEntityResponse**: `data: Maybe<ContentReportEntity>`
- **ContentReportEntityResponseCollection**: `data: Array<ContentReportEntity>`, `meta: ResponseCollectionMeta`
- **ConventionTextEntity**: `attributes: Maybe<ConventionText>`, `id: Maybe<Scalars['ID']['output']>`
- **ConventionTextEntityResponse**: `data: Maybe<ConventionTextEntity>`
- **ConventionTextEntityResponseCollection**: `data: Array<ConventionTextEntity>`, `meta: ResponseCollectionMeta`
- **ConventionTextRelationResponseCollection**: `data: Array<ConventionTextEntity>`
- **CuntryEntity**: `attributes: Maybe<Cuntry>`, `id: Maybe<Scalars['ID']['output']>`
- **CuntryEntityResponse**: `data: Maybe<CuntryEntity>`
- **CuntryEntityResponseCollection**: `data: Array<CuntryEntity>`, `meta: ResponseCollectionMeta`
- **CuntryRelationResponseCollection**: `data: Array<CuntryEntity>`
- **DeaEntity**: `attributes: Maybe<Dea>`, `id: Maybe<Scalars['ID']['output']>`
- **DeaEntityResponse**: `data: Maybe<DeaEntity>`
- **DeaEntityResponseCollection**: `data: Array<DeaEntity>`, `meta: ResponseCollectionMeta`
- **DeaRelationResponseCollection**: `data: Array<DeaEntity>`
- **DealEntity**: `attributes: Maybe<Deal>`, `id: Maybe<Scalars['ID']['output']>`
- **DealEntityResponse**: `data: Maybe<DealEntity>`
- **DealEntityResponseCollection**: `data: Array<DealEntity>`, `meta: ResponseCollectionMeta`
- **DealRelationResponseCollection**: `data: Array<DealEntity>`
- **DecisionEntity**: `attributes: Maybe<Decision>`, `id: Maybe<Scalars['ID']['output']>`
- **DecisionEntityResponse**: `data: Maybe<DecisionEntity>`
- **DecisionEntityResponseCollection**: `data: Array<DecisionEntity>`, `meta: ResponseCollectionMeta`
- **DecisionRelationResponseCollection**: `data: Array<DecisionEntity>`
- **DeffinitionEntity**: `attributes: Maybe<Deffinition>`, `id: Maybe<Scalars['ID']['output']>`
- **DeffinitionEntityResponse**: `data: Maybe<DeffinitionEntity>`
- **DeffinitionEntityResponseCollection**: `data: Array<DeffinitionEntity>`, `meta: ResponseCollectionMeta`
- **DeffinitionRelationResponseCollection**: `data: Array<DeffinitionEntity>`
- **DemoRequestEntity**: `attributes: Maybe<DemoRequest>`, `id: Maybe<Scalars['ID']['output']>`
- **DemoRequestEntityResponse**: `data: Maybe<DemoRequestEntity>`
- **DemoRequestEntityResponseCollection**: `data: Array<DemoRequestEntity>`, `meta: ResponseCollectionMeta`
- **DiscoveryPrefEntity**: `attributes: Maybe<DiscoveryPref>`, `id: Maybe<Scalars['ID']['output']>`
- **DiscoveryPrefEntityResponse**: `data: Maybe<DiscoveryPrefEntity>`
- **DiscoveryPrefEntityResponseCollection**: `data: Array<DiscoveryPrefEntity>`, `meta: ResponseCollectionMeta`
- **EventRegistrationEntity**: `attributes: Maybe<EventRegistration>`, `id: Maybe<Scalars['ID']['output']>`
- **EventRegistrationEntityResponse**: `data: Maybe<EventRegistrationEntity>`
- **EventRegistrationEntityResponseCollection**: `data: Array<EventRegistrationEntity>`, `meta: ResponseCollectionMeta`
- **EventRegistrationRelationResponseCollection**: `data: Array<EventRegistrationEntity>`
- **FiltertagEntity**: `attributes: Maybe<Filtertag>`, `id: Maybe<Scalars['ID']['output']>`
- **FiltertagEntityResponse**: `data: Maybe<FiltertagEntity>`
- **FiltertagEntityResponseCollection**: `data: Array<FiltertagEntity>`, `meta: ResponseCollectionMeta`
- **FiltertagRelationResponseCollection**: `data: Array<FiltertagEntity>`
- **FiniapruvalEntity**: `attributes: Maybe<Finiapruval>`, `id: Maybe<Scalars['ID']['output']>`
- **FiniapruvalEntityResponse**: `data: Maybe<FiniapruvalEntity>`
- **FiniapruvalEntityResponseCollection**: `data: Array<FiniapruvalEntity>`, `meta: ResponseCollectionMeta`
- **FiniapruvalRelationResponseCollection**: `data: Array<FiniapruvalEntity>`
- **FinnishedMissionEntity**: `attributes: Maybe<FinnishedMission>`, `id: Maybe<Scalars['ID']['output']>`
- **FinnishedMissionEntityResponse**: `data: Maybe<FinnishedMissionEntity>`
- **FinnishedMissionEntityResponseCollection**: `data: Array<FinnishedMissionEntity>`, `meta: ResponseCollectionMeta`
- **FinnishedMissionRelationResponseCollection**: `data: Array<FinnishedMissionEntity>`
- **ForumEntity**: `attributes: Maybe<Forum>`, `id: Maybe<Scalars['ID']['output']>`
- **ForumEntityResponse**: `data: Maybe<ForumEntity>`
- **ForumEntityResponseCollection**: `data: Array<ForumEntity>`, `meta: ResponseCollectionMeta`
- **ForumLastSeenEntity**: `attributes: Maybe<ForumLastSeen>`, `id: Maybe<Scalars['ID']['output']>`
- **ForumLastSeenEntityResponse**: `data: Maybe<ForumLastSeenEntity>`
- **ForumLastSeenEntityResponseCollection**: `data: Array<ForumLastSeenEntity>`, `meta: ResponseCollectionMeta`
- **ForumLastSeenRelationResponseCollection**: `data: Array<ForumLastSeenEntity>`
- **ForumRelationResponseCollection**: `data: Array<ForumEntity>`
- **FulfillmentStepEntity**: `attributes: Maybe<FulfillmentStep>`, `id: Maybe<Scalars['ID']['output']>`
- **FulfillmentStepEntityResponse**: `data: Maybe<FulfillmentStepEntity>`
- **FulfillmentStepEntityResponseCollection**: `data: Array<FulfillmentStepEntity>`, `meta: ResponseCollectionMeta`
- **FxRateEntity**: `attributes: Maybe<FxRate>`, `id: Maybe<Scalars['ID']['output']>`
- **FxRateEntityResponse**: `data: Maybe<FxRateEntity>`
- **FxRateEntityResponseCollection**: `data: Array<FxRateEntity>`, `meta: ResponseCollectionMeta`
- **GrowthProspectEntity**: `attributes: Maybe<GrowthProspect>`, `id: Maybe<Scalars['ID']['output']>`
- **GrowthProspectEntityResponse**: `data: Maybe<GrowthProspectEntity>`
- **GrowthProspectEntityResponseCollection**: `data: Array<GrowthProspectEntity>`, `meta: ResponseCollectionMeta`
- **HaamadaEntity**: `attributes: Maybe<Haamada>`, `id: Maybe<Scalars['ID']['output']>`
- **HaamadaEntityResponse**: `data: Maybe<HaamadaEntity>`
- **HaamadaEntityResponseCollection**: `data: Array<HaamadaEntity>`, `meta: ResponseCollectionMeta`
- **HaamadaRelationResponseCollection**: `data: Array<HaamadaEntity>`
- **HaamadapruvEntity**: `attributes: Maybe<Haamadapruv>`, `id: Maybe<Scalars['ID']['output']>`
- **HaamadapruvEntityResponse**: `data: Maybe<HaamadapruvEntity>`
- **HaamadapruvEntityResponseCollection**: `data: Array<HaamadapruvEntity>`, `meta: ResponseCollectionMeta`
- **HaamadapruvRelationResponseCollection**: `data: Array<HaamadapruvEntity>`
- **HalukaEntity**: `attributes: Maybe<Haluka>`, `id: Maybe<Scalars['ID']['output']>`
- **HalukaEntityResponse**: `data: Maybe<HalukaEntity>`
- **HalukaEntityResponseCollection**: `data: Array<HalukaEntity>`, `meta: ResponseCollectionMeta`
- **HalukaRelationResponseCollection**: `data: Array<HalukaEntity>`
- **HatzaaEntity**: `attributes: Maybe<Hatzaa>`, `id: Maybe<Scalars['ID']['output']>`
- **HatzaaEntityResponse**: `data: Maybe<HatzaaEntity>`
- **HatzaaEntityResponseCollection**: `data: Array<HatzaaEntity>`, `meta: ResponseCollectionMeta`
- **HatzaaRelationResponseCollection**: `data: Array<HatzaaEntity>`
- **HazbaahEntity**: `attributes: Maybe<Hazbaah>`, `id: Maybe<Scalars['ID']['output']>`
- **HazbaahEntityResponse**: `data: Maybe<HazbaahEntity>`
- **HazbaahEntityResponseCollection**: `data: Array<HazbaahEntity>`, `meta: ResponseCollectionMeta`
- **I18NLocaleEntity**: `attributes: Maybe<I18NLocale>`, `id: Maybe<Scalars['ID']['output']>`
- **I18NLocaleEntityResponse**: `data: Maybe<I18NLocaleEntity>`
- **I18NLocaleEntityResponseCollection**: `data: Array<I18NLocaleEntity>`, `meta: ResponseCollectionMeta`
- **IssueEntity**: `attributes: Maybe<Issue>`, `id: Maybe<Scalars['ID']['output']>`
- **IssueEntityResponse**: `data: Maybe<IssueEntity>`
- **IssueEntityResponseCollection**: `data: Array<IssueEntity>`, `meta: ResponseCollectionMeta`
- **IssueRelationResponseCollection**: `data: Array<IssueEntity>`
- **LeadActivityEntity**: `attributes: Maybe<LeadActivity>`, `id: Maybe<Scalars['ID']['output']>`
- **LeadActivityEntityResponse**: `data: Maybe<LeadActivityEntity>`
- **LeadActivityEntityResponseCollection**: `data: Array<LeadActivityEntity>`, `meta: ResponseCollectionMeta`
- **LeadActivityRelationResponseCollection**: `data: Array<LeadActivityEntity>`
- **LeadEntity**: `attributes: Maybe<Lead>`, `id: Maybe<Scalars['ID']['output']>`
- **LeadEntityResponse**: `data: Maybe<LeadEntity>`
- **LeadEntityResponseCollection**: `data: Array<LeadEntity>`, `meta: ResponseCollectionMeta`
- **LeadRelationResponseCollection**: `data: Array<LeadEntity>`
- **MaagadEntity**: `attributes: Maybe<Maagad>`, `id: Maybe<Scalars['ID']['output']>`
- **MaagadEntityResponse**: `data: Maybe<MaagadEntity>`
- **MaagadEntityResponseCollection**: `data: Array<MaagadEntity>`, `meta: ResponseCollectionMeta`
- **MaagadMemberEntity**: `attributes: Maybe<MaagadMember>`, `id: Maybe<Scalars['ID']['output']>`
- **MaagadMemberEntityResponse**: `data: Maybe<MaagadMemberEntity>`
- **MaagadMemberEntityResponseCollection**: `data: Array<MaagadMemberEntity>`, `meta: ResponseCollectionMeta`
- **MaagadMemberRelationResponseCollection**: `data: Array<MaagadMemberEntity>`
- **MaagadOfferEntity**: `attributes: Maybe<MaagadOffer>`, `id: Maybe<Scalars['ID']['output']>`
- **MaagadOfferEntityResponse**: `data: Maybe<MaagadOfferEntity>`
- **MaagadOfferEntityResponseCollection**: `data: Array<MaagadOfferEntity>`, `meta: ResponseCollectionMeta`
- **MaagadOfferRelationResponseCollection**: `data: Array<MaagadOfferEntity>`
- **MaapEntity**: `attributes: Maybe<Maap>`, `id: Maybe<Scalars['ID']['output']>`
- **MaapEntityResponse**: `data: Maybe<MaapEntity>`
- **MaapEntityResponseCollection**: `data: Array<MaapEntity>`, `meta: ResponseCollectionMeta`
- **MaapRelationResponseCollection**: `data: Array<MaapEntity>`
- **MachshirEntity**: `attributes: Maybe<Machshir>`, `id: Maybe<Scalars['ID']['output']>`
- **MachshirEntityResponse**: `data: Maybe<MachshirEntity>`
- **MachshirEntityResponseCollection**: `data: Array<MachshirEntity>`, `meta: ResponseCollectionMeta`
- **MachshirRelationResponseCollection**: `data: Array<MachshirEntity>`
- **MashaabimEntity**: `attributes: Maybe<Mashaabim>`, `id: Maybe<Scalars['ID']['output']>`
- **MashaabimEntityResponse**: `data: Maybe<MashaabimEntity>`
- **MashaabimEntityResponseCollection**: `data: Array<MashaabimEntity>`, `meta: ResponseCollectionMeta`
- **MashaabimRelationResponseCollection**: `data: Array<MashaabimEntity>`
- **MashabetahalichEntity**: `attributes: Maybe<Mashabetahalich>`, `id: Maybe<Scalars['ID']['output']>`
- **MashabetahalichEntityResponse**: `data: Maybe<MashabetahalichEntity>`
- **MashabetahalichEntityResponseCollection**: `data: Array<MashabetahalichEntity>`, `meta: ResponseCollectionMeta`
- **MashabetahalichRelationResponseCollection**: `data: Array<MashabetahalichEntity>`
- **MatanotEntity**: `attributes: Maybe<Matanot>`, `id: Maybe<Scalars['ID']['output']>`
- **MatanotEntityResponse**: `data: Maybe<MatanotEntity>`
- **MatanotEntityResponseCollection**: `data: Array<MatanotEntity>`, `meta: ResponseCollectionMeta`
- **MatanotRecipeMissionEntity**: `attributes: Maybe<MatanotRecipeMission>`, `id: Maybe<Scalars['ID']['output']>`
- **MatanotRecipeMissionEntityResponse**: `data: Maybe<MatanotRecipeMissionEntity>`
- **MatanotRecipeMissionEntityResponseCollection**: `data: Array<MatanotRecipeMissionEntity>`, `meta: ResponseCollectionMeta`
- **MatanotRecipeMissionRelationResponseCollection**: `data: Array<MatanotRecipeMissionEntity>`
- **MatanotRecipeResourceEntity**: `attributes: Maybe<MatanotRecipeResource>`, `id: Maybe<Scalars['ID']['output']>`
- **MatanotRecipeResourceEntityResponse**: `data: Maybe<MatanotRecipeResourceEntity>`
- **MatanotRecipeResourceEntityResponseCollection**: `data: Array<MatanotRecipeResourceEntity>`, `meta: ResponseCollectionMeta`
- **MatanotRecipeResourceRelationResponseCollection**: `data: Array<MatanotRecipeResourceEntity>`
- **MatanotRelationResponseCollection**: `data: Array<MatanotEntity>`
- **MatanotpendEntity**: `attributes: Maybe<Matanotpend>`, `id: Maybe<Scalars['ID']['output']>`
- **MatanotpendEntityResponse**: `data: Maybe<MatanotpendEntity>`
- **MatanotpendEntityResponseCollection**: `data: Array<MatanotpendEntity>`, `meta: ResponseCollectionMeta`
- **MatbeaEntity**: `attributes: Maybe<Matbea>`, `id: Maybe<Scalars['ID']['output']>`
- **MatbeaEntityResponse**: `data: Maybe<MatbeaEntity>`
- **MatbeaEntityResponseCollection**: `data: Array<MatbeaEntity>`, `meta: ResponseCollectionMeta`
- **MatbeaRelationResponseCollection**: `data: Array<MatbeaEntity>`
- **MatchSuggestionEntity**: `attributes: Maybe<MatchSuggestion>`, `id: Maybe<Scalars['ID']['output']>`
- **MatchSuggestionEntityResponse**: `data: Maybe<MatchSuggestionEntity>`
- **MatchSuggestionEntityResponseCollection**: `data: Array<MatchSuggestionEntity>`, `meta: ResponseCollectionMeta`
- **MatchSuggestionRelationResponseCollection**: `data: Array<MatchSuggestionEntity>`
- **MesimabetahalichEntity**: `attributes: Maybe<Mesimabetahalich>`, `id: Maybe<Scalars['ID']['output']>`
- **MesimabetahalichEntityResponse**: `data: Maybe<MesimabetahalichEntity>`
- **MesimabetahalichEntityResponseCollection**: `data: Array<MesimabetahalichEntity>`, `meta: ResponseCollectionMeta`
- **MesimabetahalichRelationResponseCollection**: `data: Array<MesimabetahalichEntity>`
- **MessageEntity**: `attributes: Maybe<Message>`, `id: Maybe<Scalars['ID']['output']>`
- **MessageEntityResponse**: `data: Maybe<MessageEntity>`
- **MessageEntityResponseCollection**: `data: Array<MessageEntity>`, `meta: ResponseCollectionMeta`
- **MessageRelationResponseCollection**: `data: Array<MessageEntity>`
- **MissionEntity**: `attributes: Maybe<Mission>`, `id: Maybe<Scalars['ID']['output']>`
- **MissionEntityResponse**: `data: Maybe<MissionEntity>`
- **MissionEntityResponseCollection**: `data: Array<MissionEntity>`, `meta: ResponseCollectionMeta`
- **MissionOfferEntity**: `attributes: Maybe<MissionOffer>`, `id: Maybe<Scalars['ID']['output']>`
- **MissionOfferEntityResponse**: `data: Maybe<MissionOfferEntity>`
- **MissionOfferEntityResponseCollection**: `data: Array<MissionOfferEntity>`, `meta: ResponseCollectionMeta`
- **MissionOfferRelationResponseCollection**: `data: Array<MissionOfferEntity>`
- **MissionRelationResponseCollection**: `data: Array<MissionEntity>`
- **ModeEntity**: `attributes: Maybe<Mode>`, `id: Maybe<Scalars['ID']['output']>`
- **ModeEntityResponse**: `data: Maybe<ModeEntity>`
- **ModeEntityResponseCollection**: `data: Array<ModeEntity>`, `meta: ResponseCollectionMeta`
- **ModeRelationResponseCollection**: `data: Array<ModeEntity>`
- **MonterEntity**: `attributes: Maybe<Monter>`, `id: Maybe<Scalars['ID']['output']>`
- **MonterEntityResponse**: `data: Maybe<MonterEntity>`
- **MonterEntityResponseCollection**: `data: Array<MonterEntity>`, `meta: ResponseCollectionMeta`
- **MonterRelationResponseCollection**: `data: Array<MonterEntity>`
- **NegoEntity**: `attributes: Maybe<Nego>`, `id: Maybe<Scalars['ID']['output']>`
- **NegoEntityResponse**: `data: Maybe<NegoEntity>`
- **NegoEntityResponseCollection**: `data: Array<NegoEntity>`, `meta: ResponseCollectionMeta`
- **NegoMashEntity**: `attributes: Maybe<NegoMash>`, `id: Maybe<Scalars['ID']['output']>`
- **NegoMashEntityResponse**: `data: Maybe<NegoMashEntity>`
- **NegoMashEntityResponseCollection**: `data: Array<NegoMashEntity>`, `meta: ResponseCollectionMeta`
- **NegoMashRelationResponseCollection**: `data: Array<NegoMashEntity>`
- **NegoRelationResponseCollection**: `data: Array<NegoEntity>`
- **NegopendmissionEntity**: `attributes: Maybe<Negopendmission>`, `id: Maybe<Scalars['ID']['output']>`
- **NegopendmissionEntityResponse**: `data: Maybe<NegopendmissionEntity>`
- **NegopendmissionEntityResponseCollection**: `data: Array<NegopendmissionEntity>`, `meta: ResponseCollectionMeta`
- **NegopendmissionRelationResponseCollection**: `data: Array<NegopendmissionEntity>`
- **NegotiationEntity**: `attributes: Maybe<Negotiation>`, `id: Maybe<Scalars['ID']['output']>`
- **NegotiationEntityResponse**: `data: Maybe<NegotiationEntity>`
- **NegotiationEntityResponseCollection**: `data: Array<NegotiationEntity>`, `meta: ResponseCollectionMeta`
- **NegotiationRelationResponseCollection**: `data: Array<NegotiationEntity>`
- **NoticeDismissalEntity**: `attributes: Maybe<NoticeDismissal>`, `id: Maybe<Scalars['ID']['output']>`
- **NoticeDismissalEntityResponse**: `data: Maybe<NoticeDismissalEntity>`
- **NoticeDismissalEntityResponseCollection**: `data: Array<NoticeDismissalEntity>`, `meta: ResponseCollectionMeta`
- **NoticePrefEntity**: `attributes: Maybe<NoticePref>`, `id: Maybe<Scalars['ID']['output']>`
- **NoticePrefEntityResponse**: `data: Maybe<NoticePrefEntity>`
- **NoticePrefEntityResponseCollection**: `data: Array<NoticePrefEntity>`, `meta: ResponseCollectionMeta`
- **OpenMashaabimEntity**: `attributes: Maybe<OpenMashaabim>`, `id: Maybe<Scalars['ID']['output']>`
- **OpenMashaabimEntityResponse**: `data: Maybe<OpenMashaabimEntity>`
- **OpenMashaabimEntityResponseCollection**: `data: Array<OpenMashaabimEntity>`, `meta: ResponseCollectionMeta`
- **OpenMashaabimRelationResponseCollection**: `data: Array<OpenMashaabimEntity>`
- **OpenMissionEntity**: `attributes: Maybe<OpenMission>`, `id: Maybe<Scalars['ID']['output']>`
- **OpenMissionEntityResponse**: `data: Maybe<OpenMissionEntity>`
- **OpenMissionEntityResponseCollection**: `data: Array<OpenMissionEntity>`, `meta: ResponseCollectionMeta`
- **OpenMissionRelationResponseCollection**: `data: Array<OpenMissionEntity>`
- **OpportunityEntity**: `attributes: Maybe<Opportunity>`, `id: Maybe<Scalars['ID']['output']>`
- **OpportunityEntityResponse**: `data: Maybe<OpportunityEntity>`
- **OpportunityEntityResponseCollection**: `data: Array<OpportunityEntity>`, `meta: ResponseCollectionMeta`
- **OpportunityRelationResponseCollection**: `data: Array<OpportunityEntity>`
- **OrderEntity**: `attributes: Maybe<Order>`, `id: Maybe<Scalars['ID']['output']>`
- **OrderEntityResponse**: `data: Maybe<OrderEntity>`
- **OrderEntityResponseCollection**: `data: Array<OrderEntity>`, `meta: ResponseCollectionMeta`
- **OrderLineEntity**: `attributes: Maybe<OrderLine>`, `id: Maybe<Scalars['ID']['output']>`
- **OrderLineEntityResponse**: `data: Maybe<OrderLineEntity>`
- **OrderLineEntityResponseCollection**: `data: Array<OrderLineEntity>`, `meta: ResponseCollectionMeta`
- **OrderLineRelationResponseCollection**: `data: Array<OrderLineEntity>`
- **OrderRelationResponseCollection**: `data: Array<OrderEntity>`
- **OutreachEntity**: `attributes: Maybe<Outreach>`, `id: Maybe<Scalars['ID']['output']>`
- **OutreachEntityResponse**: `data: Maybe<OutreachEntity>`
- **OutreachEntityResponseCollection**: `data: Array<OutreachEntity>`, `meta: ResponseCollectionMeta`
- **OutreachRelationResponseCollection**: `data: Array<OutreachEntity>`
- **PartofEntity**: `attributes: Maybe<Partof>`, `id: Maybe<Scalars['ID']['output']>`
- **PartofEntityResponse**: `data: Maybe<PartofEntity>`
- **PartofEntityResponseCollection**: `data: Array<PartofEntity>`, `meta: ResponseCollectionMeta`
- **PartofRelationResponseCollection**: `data: Array<PartofEntity>`
- **PendmEntity**: `attributes: Maybe<Pendm>`, `id: Maybe<Scalars['ID']['output']>`
- **PendmEntityResponse**: `data: Maybe<PendmEntity>`
- **PendmEntityResponseCollection**: `data: Array<PendmEntity>`, `meta: ResponseCollectionMeta`
- **PendmRelationResponseCollection**: `data: Array<PendmEntity>`
- **PgishaEntity**: `attributes: Maybe<Pgisha>`, `id: Maybe<Scalars['ID']['output']>`
- **PgishaEntityResponse**: `data: Maybe<PgishaEntity>`
- **PgishaEntityResponseCollection**: `data: Array<PgishaEntity>`, `meta: ResponseCollectionMeta`
- **PgishaRelationResponseCollection**: `data: Array<PgishaEntity>`
- **PgishauserEntity**: `attributes: Maybe<Pgishauser>`, `id: Maybe<Scalars['ID']['output']>`
- **PgishauserEntityResponse**: `data: Maybe<PgishauserEntity>`
- **PgishauserEntityResponseCollection**: `data: Array<PgishauserEntity>`, `meta: ResponseCollectionMeta`
- **PgishauserRelationResponseCollection**: `data: Array<PgishauserEntity>`
- **PgishauserpendEntity**: `attributes: Maybe<Pgishauserpend>`, `id: Maybe<Scalars['ID']['output']>`
- **PgishauserpendEntityResponse**: `data: Maybe<PgishauserpendEntity>`
- **PgishauserpendEntityResponseCollection**: `data: Array<PgishauserpendEntity>`, `meta: ResponseCollectionMeta`
- **PgishauserpendRelationResponseCollection**: `data: Array<PgishauserpendEntity>`
- **PledgeEntity**: `attributes: Maybe<Pledge>`, `id: Maybe<Scalars['ID']['output']>`
- **PledgeEntityResponse**: `data: Maybe<PledgeEntity>`
- **PledgeEntityResponseCollection**: `data: Array<PledgeEntity>`, `meta: ResponseCollectionMeta`
- **PledgeRelationResponseCollection**: `data: Array<PledgeEntity>`
- **PluginEntity**: `attributes: Maybe<Plugin>`, `id: Maybe<Scalars['ID']['output']>`
- **PluginEntityResponse**: `data: Maybe<PluginEntity>`
- **PluginEntityResponseCollection**: `data: Array<PluginEntity>`, `meta: ResponseCollectionMeta`
- **PluginInstallEntity**: `attributes: Maybe<PluginInstall>`, `id: Maybe<Scalars['ID']['output']>`
- **PluginInstallEntityResponse**: `data: Maybe<PluginInstallEntity>`
- **PluginInstallEntityResponseCollection**: `data: Array<PluginInstallEntity>`, `meta: ResponseCollectionMeta`
- **PluginRecordEntity**: `attributes: Maybe<PluginRecord>`, `id: Maybe<Scalars['ID']['output']>`
- **PluginRecordEntityResponse**: `data: Maybe<PluginRecordEntity>`
- **PluginRecordEntityResponseCollection**: `data: Array<PluginRecordEntity>`, `meta: ResponseCollectionMeta`
- **PmashEntity**: `attributes: Maybe<Pmash>`, `id: Maybe<Scalars['ID']['output']>`
- **PmashEntityResponse**: `data: Maybe<PmashEntity>`
- **PmashEntityResponseCollection**: `data: Array<PmashEntity>`, `meta: ResponseCollectionMeta`
- **PmashRelationResponseCollection**: `data: Array<PmashEntity>`
- **PositionEntity**: `attributes: Maybe<Position>`, `id: Maybe<Scalars['ID']['output']>`
- **PositionEntityResponse**: `data: Maybe<PositionEntity>`
- **PositionEntityResponseCollection**: `data: Array<PositionEntity>`, `meta: ResponseCollectionMeta`
- **PositionRelationResponseCollection**: `data: Array<PositionEntity>`
- **PricePointEntity**: `attributes: Maybe<PricePoint>`, `id: Maybe<Scalars['ID']['output']>`
- **PricePointEntityResponse**: `data: Maybe<PricePointEntity>`
- **PricePointEntityResponseCollection**: `data: Array<PricePointEntity>`, `meta: ResponseCollectionMeta`
- **ProductOptionEntity**: `attributes: Maybe<ProductOption>`, `id: Maybe<Scalars['ID']['output']>`
- **ProductOptionEntityResponse**: `data: Maybe<ProductOptionEntity>`
- **ProductOptionEntityResponseCollection**: `data: Array<ProductOptionEntity>`, `meta: ResponseCollectionMeta`
- **ProductOptionRelationResponseCollection**: `data: Array<ProductOptionEntity>`
- **ProductVariantEntity**: `attributes: Maybe<ProductVariant>`, `id: Maybe<Scalars['ID']['output']>`
- **ProductVariantEntityResponse**: `data: Maybe<ProductVariantEntity>`
- **ProductVariantEntityResponseCollection**: `data: Array<ProductVariantEntity>`, `meta: ResponseCollectionMeta`
- **ProductVariantRelationResponseCollection**: `data: Array<ProductVariantEntity>`
- **ProjectEntity**: `attributes: Maybe<Project>`, `id: Maybe<Scalars['ID']['output']>`
- **ProjectEntityResponse**: `data: Maybe<ProjectEntity>`
- **ProjectEntityResponseCollection**: `data: Array<ProjectEntity>`, `meta: ResponseCollectionMeta`
- **ProjectPlanBoardEntity**: `attributes: Maybe<ProjectPlanBoard>`, `id: Maybe<Scalars['ID']['output']>`
- **ProjectPlanBoardEntityResponse**: `data: Maybe<ProjectPlanBoardEntity>`
- **ProjectPlanBoardEntityResponseCollection**: `data: Array<ProjectPlanBoardEntity>`, `meta: ResponseCollectionMeta`
- **ProjectPlanBoardRelationResponseCollection**: `data: Array<ProjectPlanBoardEntity>`
- **ProjectPlanItemEntity**: `attributes: Maybe<ProjectPlanItem>`, `id: Maybe<Scalars['ID']['output']>`
- **ProjectPlanItemEntityResponse**: `data: Maybe<ProjectPlanItemEntity>`
- **ProjectPlanItemEntityResponseCollection**: `data: Array<ProjectPlanItemEntity>`, `meta: ResponseCollectionMeta`
- **ProjectPlanItemRelationResponseCollection**: `data: Array<ProjectPlanItemEntity>`
- **ProjectRelationResponseCollection**: `data: Array<ProjectEntity>`
- **ProjectRepoEntity**: `attributes: Maybe<ProjectRepo>`, `id: Maybe<Scalars['ID']['output']>`
- **ProjectRepoEntityResponse**: `data: Maybe<ProjectRepoEntity>`
- **ProjectRepoEntityResponseCollection**: `data: Array<ProjectRepoEntity>`, `meta: ResponseCollectionMeta`
- **ProjectRepoRelationResponseCollection**: `data: Array<ProjectRepoEntity>`
- **PromotionEntity**: `attributes: Maybe<Promotion>`, `id: Maybe<Scalars['ID']['output']>`
- **PromotionEntityResponse**: `data: Maybe<PromotionEntity>`
- **PromotionEntityResponseCollection**: `data: Array<PromotionEntity>`, `meta: ResponseCollectionMeta`
- **PromotionRelationResponseCollection**: `data: Array<PromotionEntity>`
- **ProviderProfileEntity**: `attributes: Maybe<ProviderProfile>`, `id: Maybe<Scalars['ID']['output']>`
- **ProviderProfileEntityResponse**: `data: Maybe<ProviderProfileEntity>`
- **ProviderProfileEntityResponseCollection**: `data: Array<ProviderProfileEntity>`, `meta: ResponseCollectionMeta`
- **RatsonEntity**: `attributes: Maybe<Ratson>`, `id: Maybe<Scalars['ID']['output']>`
- **RatsonEntityResponse**: `data: Maybe<RatsonEntity>`
- **RatsonEntityResponseCollection**: `data: Array<RatsonEntity>`, `meta: ResponseCollectionMeta`
- **RatsonMatchJobEntity**: `attributes: Maybe<RatsonMatchJob>`, `id: Maybe<Scalars['ID']['output']>`
- **RatsonMatchJobEntityResponse**: `data: Maybe<RatsonMatchJobEntity>`
- **RatsonMatchJobEntityResponseCollection**: `data: Array<RatsonMatchJobEntity>`, `meta: ResponseCollectionMeta`
- **RatsonMatchJobRelationResponseCollection**: `data: Array<RatsonMatchJobEntity>`
- **RatsonProposalEntity**: `attributes: Maybe<RatsonProposal>`, `id: Maybe<Scalars['ID']['output']>`
- **RatsonProposalEntityResponse**: `data: Maybe<RatsonProposalEntity>`
- **RatsonProposalEntityResponseCollection**: `data: Array<RatsonProposalEntity>`, `meta: ResponseCollectionMeta`
- **RatsonProposalRelationResponseCollection**: `data: Array<RatsonProposalEntity>`
- **RatsonRelationResponseCollection**: `data: Array<RatsonEntity>`
- **RatsonShareEntity**: `attributes: Maybe<RatsonShare>`, `id: Maybe<Scalars['ID']['output']>`
- **RatsonShareEntityResponse**: `data: Maybe<RatsonShareEntity>`
- **RatsonShareEntityResponseCollection**: `data: Array<RatsonShareEntity>`, `meta: ResponseCollectionMeta`
- **RatsonShareRelationResponseCollection**: `data: Array<RatsonShareEntity>`
- **ResourceBookingEntity**: `attributes: Maybe<ResourceBooking>`, `id: Maybe<Scalars['ID']['output']>`
- **ResourceBookingEntityResponse**: `data: Maybe<ResourceBookingEntity>`
- **ResourceBookingEntityResponseCollection**: `data: Array<ResourceBookingEntity>`, `meta: ResponseCollectionMeta`
- **ResourceBookingRelationResponseCollection**: `data: Array<ResourceBookingEntity>`
- **RichtextEntity**: `attributes: Maybe<Richtext>`, `id: Maybe<Scalars['ID']['output']>`
- **RichtextEntityResponse**: `data: Maybe<RichtextEntity>`
- **RichtextEntityResponseCollection**: `data: Array<RichtextEntity>`, `meta: ResponseCollectionMeta`
- **RichtextRelationResponseCollection**: `data: Array<RichtextEntity>`
- **RikmaEventEntity**: `attributes: Maybe<RikmaEvent>`, `id: Maybe<Scalars['ID']['output']>`
- **RikmaEventEntityResponse**: `data: Maybe<RikmaEventEntity>`
- **RikmaEventEntityResponseCollection**: `data: Array<RikmaEventEntity>`, `meta: ResponseCollectionMeta`
- **RikmaEventRelationResponseCollection**: `data: Array<RikmaEventEntity>`
- **RikmaStakeEntity**: `attributes: Maybe<RikmaStake>`, `id: Maybe<Scalars['ID']['output']>`
- **RikmaStakeEntityResponse**: `data: Maybe<RikmaStakeEntity>`
- **RikmaStakeEntityResponseCollection**: `data: Array<RikmaStakeEntity>`, `meta: ResponseCollectionMeta`
- **RikmaStakeRelationResponseCollection**: `data: Array<RikmaStakeEntity>`
- **RikmashEntity**: `attributes: Maybe<Rikmash>`, `id: Maybe<Scalars['ID']['output']>`
- **RikmashEntityResponse**: `data: Maybe<RikmashEntity>`
- **RikmashEntityResponseCollection**: `data: Array<RikmashEntity>`, `meta: ResponseCollectionMeta`
- **RikmashRelationResponseCollection**: `data: Array<RikmashEntity>`
- **RosterPeriodEntity**: `attributes: Maybe<RosterPeriod>`, `id: Maybe<Scalars['ID']['output']>`
- **RosterPeriodEntityResponse**: `data: Maybe<RosterPeriodEntity>`
- **RosterPeriodEntityResponseCollection**: `data: Array<RosterPeriodEntity>`, `meta: ResponseCollectionMeta`
- **RosterPeriodRelationResponseCollection**: `data: Array<RosterPeriodEntity>`
- **SaleEntity**: `attributes: Maybe<Sale>`, `id: Maybe<Scalars['ID']['output']>`
- **SaleEntityResponse**: `data: Maybe<SaleEntity>`
- **SaleEntityResponseCollection**: `data: Array<SaleEntity>`, `meta: ResponseCollectionMeta`
- **SaleRelationResponseCollection**: `data: Array<SaleEntity>`
- **SealedEnvelopeEntity**: `attributes: Maybe<SealedEnvelope>`, `id: Maybe<Scalars['ID']['output']>`
- **SealedEnvelopeEntityResponse**: `data: Maybe<SealedEnvelopeEntity>`
- **SealedEnvelopeEntityResponseCollection**: `data: Array<SealedEnvelopeEntity>`, `meta: ResponseCollectionMeta`
- **SeederEntity**: `attributes: Maybe<Seeder>`, `id: Maybe<Scalars['ID']['output']>`
- **SeederEntityResponse**: `data: Maybe<SeederEntity>`
- **SeederEntityResponseCollection**: `data: Array<SeederEntity>`, `meta: ResponseCollectionMeta`
- **SeederRelationResponseCollection**: `data: Array<SeederEntity>`
- **SheirutEntity**: `attributes: Maybe<Sheirut>`, `id: Maybe<Scalars['ID']['output']>`
- **SheirutEntityResponse**: `data: Maybe<SheirutEntity>`
- **SheirutEntityResponseCollection**: `data: Array<SheirutEntity>`, `meta: ResponseCollectionMeta`
- **SheirutFulfillmentEntity**: `attributes: Maybe<SheirutFulfillment>`, `id: Maybe<Scalars['ID']['output']>`
- **SheirutFulfillmentEntityResponse**: `data: Maybe<SheirutFulfillmentEntity>`
- **SheirutFulfillmentEntityResponseCollection**: `data: Array<SheirutFulfillmentEntity>`, `meta: ResponseCollectionMeta`
- **SheirutFulfillmentRelationResponseCollection**: `data: Array<SheirutFulfillmentEntity>`
- **SheirutRelationResponseCollection**: `data: Array<SheirutEntity>`
- **SheirutnegoEntity**: `attributes: Maybe<Sheirutnego>`, `id: Maybe<Scalars['ID']['output']>`
- **SheirutnegoEntityResponse**: `data: Maybe<SheirutnegoEntity>`
- **SheirutnegoEntityResponseCollection**: `data: Array<SheirutnegoEntity>`, `meta: ResponseCollectionMeta`
- **SheirutnegoRelationResponseCollection**: `data: Array<SheirutnegoEntity>`
- **SheirutpendEntity**: `attributes: Maybe<Sheirutpend>`, `id: Maybe<Scalars['ID']['output']>`
- **SheirutpendEntityResponse**: `data: Maybe<SheirutpendEntity>`
- **SheirutpendEntityResponseCollection**: `data: Array<SheirutpendEntity>`, `meta: ResponseCollectionMeta`
- **SheirutpendRelationResponseCollection**: `data: Array<SheirutpendEntity>`
- **ShiftAssignmentEntity**: `attributes: Maybe<ShiftAssignment>`, `id: Maybe<Scalars['ID']['output']>`
- **ShiftAssignmentEntityResponse**: `data: Maybe<ShiftAssignmentEntity>`
- **ShiftAssignmentEntityResponseCollection**: `data: Array<ShiftAssignmentEntity>`, `meta: ResponseCollectionMeta`
- **ShiftAssignmentRelationResponseCollection**: `data: Array<ShiftAssignmentEntity>`
- **ShiftAvailabilityEntity**: `attributes: Maybe<ShiftAvailability>`, `id: Maybe<Scalars['ID']['output']>`
- **ShiftAvailabilityEntityResponse**: `data: Maybe<ShiftAvailabilityEntity>`
- **ShiftAvailabilityEntityResponseCollection**: `data: Array<ShiftAvailabilityEntity>`, `meta: ResponseCollectionMeta`
- **ShiftAvailabilityRelationResponseCollection**: `data: Array<ShiftAvailabilityEntity>`
- **ShiftEntity**: `attributes: Maybe<Shift>`, `id: Maybe<Scalars['ID']['output']>`
- **ShiftEntityResponse**: `data: Maybe<ShiftEntity>`
- **ShiftEntityResponseCollection**: `data: Array<ShiftEntity>`, `meta: ResponseCollectionMeta`
- **ShiftPlanEntity**: `attributes: Maybe<ShiftPlan>`, `id: Maybe<Scalars['ID']['output']>`
- **ShiftPlanEntityResponse**: `data: Maybe<ShiftPlanEntity>`
- **ShiftPlanEntityResponseCollection**: `data: Array<ShiftPlanEntity>`, `meta: ResponseCollectionMeta`
- **ShiftPlanRelationResponseCollection**: `data: Array<ShiftPlanEntity>`
- **ShiftRelationResponseCollection**: `data: Array<ShiftEntity>`
- **SidurEntity**: `attributes: Maybe<Sidur>`, `id: Maybe<Scalars['ID']['output']>`
- **SidurEntityResponse**: `data: Maybe<SidurEntity>`
- **SidurEntityResponseCollection**: `data: Array<SidurEntity>`, `meta: ResponseCollectionMeta`
- **SiteReportEntity**: `attributes: Maybe<SiteReport>`, `id: Maybe<Scalars['ID']['output']>`
- **SiteReportEntityResponse**: `data: Maybe<SiteReportEntity>`
- **SiteReportEntityResponseCollection**: `data: Array<SiteReportEntity>`, `meta: ResponseCollectionMeta`
- **SiteShareContributionEntity**: `attributes: Maybe<SiteShareContribution>`, `id: Maybe<Scalars['ID']['output']>`
- **SiteShareContributionEntityResponse**: `data: Maybe<SiteShareContributionEntity>`
- **SiteShareContributionEntityResponseCollection**: `data: Array<SiteShareContributionEntity>`, `meta: ResponseCollectionMeta`
- **SiteShareContributionRelationResponseCollection**: `data: Array<SiteShareContributionEntity>`
- **SkillEntity**: `attributes: Maybe<Skill>`, `id: Maybe<Scalars['ID']['output']>`
- **SkillEntityResponse**: `data: Maybe<SkillEntity>`
- **SkillEntityResponseCollection**: `data: Array<SkillEntity>`, `meta: ResponseCollectionMeta`
- **SkillRelationResponseCollection**: `data: Array<SkillEntity>`
- **SolutionEntity**: `attributes: Maybe<Solution>`, `id: Maybe<Scalars['ID']['output']>`
- **SolutionEntityResponse**: `data: Maybe<SolutionEntity>`
- **SolutionEntityResponseCollection**: `data: Array<SolutionEntity>`, `meta: ResponseCollectionMeta`
- **SolutionRelationResponseCollection**: `data: Array<SolutionEntity>`
- **SpEntity**: `attributes: Maybe<Sp>`, `id: Maybe<Scalars['ID']['output']>`
- **SpEntityResponse**: `data: Maybe<SpEntity>`
- **SpEntityResponseCollection**: `data: Array<SpEntity>`, `meta: ResponseCollectionMeta`
- **SpRelationResponseCollection**: `data: Array<SpEntity>`
- **SpaceDocEntity**: `attributes: Maybe<SpaceDoc>`, `id: Maybe<Scalars['ID']['output']>`
- **SpaceDocEntityResponse**: `data: Maybe<SpaceDocEntity>`
- **SpaceDocEntityResponseCollection**: `data: Array<SpaceDocEntity>`, `meta: ResponseCollectionMeta`
- **SpaceDocRelationResponseCollection**: `data: Array<SpaceDocEntity>`
- **StipendPaymentEntity**: `attributes: Maybe<StipendPayment>`, `id: Maybe<Scalars['ID']['output']>`
- **StipendPaymentEntityResponse**: `data: Maybe<StipendPaymentEntity>`
- **StipendPaymentEntityResponseCollection**: `data: Array<StipendPaymentEntity>`, `meta: ResponseCollectionMeta`
- **StipendPaymentRelationResponseCollection**: `data: Array<StipendPaymentEntity>`
- **StipendPledgeEntity**: `attributes: Maybe<StipendPledge>`, `id: Maybe<Scalars['ID']['output']>`
- **StipendPledgeEntityResponse**: `data: Maybe<StipendPledgeEntity>`
- **StipendPledgeEntityResponseCollection**: `data: Array<StipendPledgeEntity>`, `meta: ResponseCollectionMeta`
- **StipendPledgeRelationResponseCollection**: `data: Array<StipendPledgeEntity>`
- **StipendProgramEntity**: `attributes: Maybe<StipendProgram>`, `id: Maybe<Scalars['ID']['output']>`
- **StipendProgramEntityResponse**: `data: Maybe<StipendProgramEntity>`
- **StipendProgramEntityResponseCollection**: `data: Array<StipendProgramEntity>`, `meta: ResponseCollectionMeta`
- **StipendProgramRelationResponseCollection**: `data: Array<StipendProgramEntity>`
- **TafkidimEntity**: `attributes: Maybe<Tafkidim>`, `id: Maybe<Scalars['ID']['output']>`
- **TafkidimEntityResponse**: `data: Maybe<TafkidimEntity>`
- **TafkidimEntityResponseCollection**: `data: Array<TafkidimEntity>`, `meta: ResponseCollectionMeta`
- **TafkidimRelationResponseCollection**: `data: Array<TafkidimEntity>`
- **TextTranslationEntity**: `attributes: Maybe<TextTranslation>`, `id: Maybe<Scalars['ID']['output']>`
- **TextTranslationEntityResponse**: `data: Maybe<TextTranslationEntity>`
- **TextTranslationEntityResponseCollection**: `data: Array<TextTranslationEntity>`, `meta: ResponseCollectionMeta`
- **TikunolamEntity**: `attributes: Maybe<Tikunolam>`, `id: Maybe<Scalars['ID']['output']>`
- **TikunolamEntityResponse**: `data: Maybe<TikunolamEntity>`
- **TikunolamEntityResponseCollection**: `data: Array<TikunolamEntity>`, `meta: ResponseCollectionMeta`
- **TikunolamRelationResponseCollection**: `data: Array<TikunolamEntity>`
- **TimegramaEntity**: `attributes: Maybe<Timegrama>`, `id: Maybe<Scalars['ID']['output']>`
- **TimegramaEntityResponse**: `data: Maybe<TimegramaEntity>`
- **TimegramaEntityResponseCollection**: `data: Array<TimegramaEntity>`, `meta: ResponseCollectionMeta`
- **TimegramaRelationResponseCollection**: `data: Array<TimegramaEntity>`
- **TimerEntity**: `attributes: Maybe<Timer>`, `id: Maybe<Scalars['ID']['output']>`
- **TimerEntityResponse**: `data: Maybe<TimerEntity>`
- **TimerEntityResponseCollection**: `data: Array<TimerEntity>`, `meta: ResponseCollectionMeta`
- **TimerRelationResponseCollection**: `data: Array<TimerEntity>`
- **TosplitEntity**: `attributes: Maybe<Tosplit>`, `id: Maybe<Scalars['ID']['output']>`
- **TosplitEntityResponse**: `data: Maybe<TosplitEntity>`
- **TosplitEntityResponseCollection**: `data: Array<TosplitEntity>`, `meta: ResponseCollectionMeta`
- **TosplitRelationResponseCollection**: `data: Array<TosplitEntity>`
- **TranslateEntity**: `attributes: Maybe<Translate>`, `id: Maybe<Scalars['ID']['output']>`
- **TranslateEntityResponse**: `data: Maybe<TranslateEntity>`
- **TranslateEntityResponseCollection**: `data: Array<TranslateEntity>`, `meta: ResponseCollectionMeta`
- **UploadFileEntity**: `attributes: Maybe<UploadFile>`, `id: Maybe<Scalars['ID']['output']>`
- **UploadFileEntityResponse**: `data: Maybe<UploadFileEntity>`
- **UploadFileEntityResponseCollection**: `data: Array<UploadFileEntity>`, `meta: ResponseCollectionMeta`
- **UploadFileRelationResponseCollection**: `data: Array<UploadFileEntity>`
- **UploadFolderEntity**: `attributes: Maybe<UploadFolder>`, `id: Maybe<Scalars['ID']['output']>`
- **UploadFolderEntityResponse**: `data: Maybe<UploadFolderEntity>`
- **UploadFolderEntityResponseCollection**: `data: Array<UploadFolderEntity>`, `meta: ResponseCollectionMeta`
- **UploadFolderRelationResponseCollection**: `data: Array<UploadFolderEntity>`
- **UserKeyEntity**: `attributes: Maybe<UserKey>`, `id: Maybe<Scalars['ID']['output']>`
- **UserKeyEntityResponse**: `data: Maybe<UserKeyEntity>`
- **UserKeyEntityResponseCollection**: `data: Array<UserKeyEntity>`, `meta: ResponseCollectionMeta`
- **UsersPermissionsPermissionEntity**: `attributes: Maybe<UsersPermissionsPermission>`, `id: Maybe<Scalars['ID']['output']>`
- **UsersPermissionsPermissionRelationResponseCollection**: `data: Array<UsersPermissionsPermissionEntity>`
- **UsersPermissionsRoleEntity**: `attributes: Maybe<UsersPermissionsRole>`, `id: Maybe<Scalars['ID']['output']>`
- **UsersPermissionsRoleEntityResponse**: `data: Maybe<UsersPermissionsRoleEntity>`
- **UsersPermissionsRoleEntityResponseCollection**: `data: Array<UsersPermissionsRoleEntity>`, `meta: ResponseCollectionMeta`
- **UsersPermissionsUserEntity**: `attributes: Maybe<UsersPermissionsUser>`, `id: Maybe<Scalars['ID']['output']>`
- **UsersPermissionsUserEntityResponse**: `data: Maybe<UsersPermissionsUserEntity>`
- **UsersPermissionsUserEntityResponseCollection**: `data: Array<UsersPermissionsUserEntity>`, `meta: ResponseCollectionMeta`
- **UsersPermissionsUserRelationResponseCollection**: `data: Array<UsersPermissionsUserEntity>`
- **VallueEntity**: `attributes: Maybe<Vallue>`, `id: Maybe<Scalars['ID']['output']>`
- **VallueEntityResponse**: `data: Maybe<VallueEntity>`
- **VallueEntityResponseCollection**: `data: Array<VallueEntity>`, `meta: ResponseCollectionMeta`
- **VallueRelationResponseCollection**: `data: Array<VallueEntity>`
- **VoteEntity**: `attributes: Maybe<Vote>`, `id: Maybe<Scalars['ID']['output']>`
- **VoteEntityResponse**: `data: Maybe<VoteEntity>`
- **VoteEntityResponseCollection**: `data: Array<VoteEntity>`, `meta: ResponseCollectionMeta`
- **VoteRelationResponseCollection**: `data: Array<VoteEntity>`
- **WantEntity**: `attributes: Maybe<Want>`, `id: Maybe<Scalars['ID']['output']>`
- **WantEntityResponse**: `data: Maybe<WantEntity>`
- **WantEntityResponseCollection**: `data: Array<WantEntity>`, `meta: ResponseCollectionMeta`
- **WantRelationResponseCollection**: `data: Array<WantEntity>`
- **WelcomTopEntity**: `attributes: Maybe<WelcomTop>`, `id: Maybe<Scalars['ID']['output']>`
- **WelcomTopEntityResponse**: `data: Maybe<WelcomTopEntity>`
- **WelcomTopEntityResponseCollection**: `data: Array<WelcomTopEntity>`, `meta: ResponseCollectionMeta`
- **WelcomTopRelationResponseCollection**: `data: Array<WelcomTopEntity>`
- **WhatandwhyEntity**: `attributes: Maybe<Whatandwhy>`, `id: Maybe<Scalars['ID']['output']>`
- **WhatandwhyEntityResponse**: `data: Maybe<WhatandwhyEntity>`
- **WhatandwhyRelationResponseCollection**: `data: Array<WhatandwhyEntity>`
- **WorkWayEntity**: `attributes: Maybe<WorkWay>`, `id: Maybe<Scalars['ID']['output']>`
- **WorkWayEntityResponse**: `data: Maybe<WorkWayEntity>`
- **WorkWayEntityResponseCollection**: `data: Array<WorkWayEntity>`, `meta: ResponseCollectionMeta`
- **WorkWayRelationResponseCollection**: `data: Array<WorkWayEntity>`
- **YatEntity**: `attributes: Maybe<Yat>`, `id: Maybe<Scalars['ID']['output']>`
- **YatEntityResponse**: `data: Maybe<YatEntity>`
- **YatEntityResponseCollection**: `data: Array<YatEntity>`, `meta: ResponseCollectionMeta`
- **ZoharEntity**: `attributes: Maybe<Zohar>`, `id: Maybe<Scalars['ID']['output']>`
- **ZoharEntityResponse**: `data: Maybe<ZoharEntity>`
- **ZoharEntityResponseCollection**: `data: Array<ZoharEntity>`, `meta: ResponseCollectionMeta`
- **ZoharRelationResponseCollection**: `data: Array<ZoharEntity>`
</details>

---

## 🔢 Enum Types (238)

<details>
<summary>Click to expand all 238 enum types</summary>

- **Enum_Act_Hashivut**: 
- **Enum_Act_Source**: 
- **Enum_Amanaanswer_Because**: 
- **Enum_Amanaproposal_Kind**: 
- **Enum_Amanaproposal_Origin**: 
- **Enum_Amanaproposal_State**: 
- **Enum_Amanasaying_Kind**: 
- **Enum_Amanasaying_State**: 
- **Enum_Amanasignature_Endedby**: 
- **Enum_Amanatext_Source**: 
- **Enum_Amanatext_State**: 
- **Enum_Amanaversion_State**: 
- **Enum_Apikey_Env**: 
- **Enum_Argument_Authortype**: 
- **Enum_Argument_Stance**: 
- **Enum_Assistantsession_Kind**: 
- **Enum_Assistantsession_Startedvia**: 
- **Enum_Assistantsession_Status**: 
- **Enum_Clause_Authortype**: 
- **Enum_Clause_Origin**: 
- **Enum_Componentdesisionnegoarch_Hoursoutcome**: 
- **Enum_Componentdesisionnegoarch_Kindof**: 
- **Enum_Componentdesisionnegoarch_Mode**: 
- **Enum_Componentdesisionnegom_Kindof**: 
- **Enum_Componentdesisionnegopromo_Kind**: 
- **Enum_Componentdesisionnegopromo_Mode**: 
- **Enum_Componentdesisionnegostipend_Mode**: 
- **Enum_Componentdesisionnegostipend_Recourse**: 
- **Enum_Componentdesisionnegostipend_Scope**: 
- **Enum_Componenteventssession_Room**: 
- **Enum_Componenteventssession_State**: 
- **Enum_Componentnewextractedmissions_Importance**: 
- **Enum_Componentnewextractedresources_Importance**: 
- **Enum_Componentnewextractedresources_Kindof**: 
- **Enum_Componentnewlocation_Location_Mode**: 
- **Enum_Componentnewnegom_Kindof**: 
- **Enum_Componentnewwillingnessentries_Item_Kind**: 
- **Enum_Componentprojectsatcostentry_Status**: 
- **Enum_Componentprojectshandoff_Phase**: 
- **Enum_Componentprojectshandoff_Via**: 
- **Enum_Componentprojectsnegom_Kindof**: 
- **Enum_Contentreport_Outcome**: 
- **Enum_Contentreport_Reason**: 
- **Enum_Contentreport_Status**: 
- **Enum_Decision_Archscope**: 
- **Enum_Decision_Archsource**: 
- **Enum_Decision_Kind**: 
- **Enum_Decision_Swapstatus**: 
- **Enum_Decision_Targetkind**: 
- **Enum_Demorequest_Status**: 
- **Enum_Demorequest_Timemode**: 
- **Enum_Demorequest_Track**: 
- **Enum_Discoverypref_Allowsendfor**: 
- **Enum_Discoverypref_Mode**: 
- **Enum_Eventregistration_Status**: 
- **Enum_Forum_Spec**: 
- **Enum_Fulfillmentstep_Batching**: 
- **Enum_Fulfillmentstep_Consentstate**: 
- **Enum_Fulfillmentstep_Effect**: 
- **Enum_Fulfillmentstep_Per**: 
- **Enum_Fulfillmentstep_Routing**: 
- **Enum_Fulfillmentstep_Scope**: 
- **Enum_Fulfillmentstep_Target**: 
- **Enum_Growthprospect_Furthest**: 
- **Enum_Growthprospect_Lang**: 
- **Enum_Growthprospect_Stage**: 
- **Enum_Haluka_Adjustdirection**: 
- **Enum_Haluka_Settledby**: 
- **Enum_Haluka_Transferstatus**: 
- **Enum_Issue_Origin**: 
- **Enum_Leadactivity_Direction**: 
- **Enum_Leadactivity_Kind**: 
- **Enum_Lead_Pausedreason**: 
- **Enum_Lead_Source**: 
- **Enum_Lead_Status**: 
- **Enum_Maagadmember_Status_Member**: 
- **Enum_Maagadmember_Visibility**: 
- **Enum_Maagadoffer_Below_Min_Mode**: 
- **Enum_Maagadoffer_Recurrence**: 
- **Enum_Maagadoffer_Status_Offer**: 
- **Enum_Maagad_Origin**: 
- **Enum_Maagad_Scope**: 
- **Enum_Maagad_Status_Maagad**: 
- **Enum_Maap_Unit**: 
- **Enum_Mashaabim_Kindof**: 
- **Enum_Mashabetahalich_Accounting**: 
- **Enum_Mashabetahalich_Kindof**: 
- **Enum_Mashabetahalich_Lifecycle**: 
- **Enum_Mashabetahalich_Status_Mashab**: 
- **Enum_Mashabetahalich_Unit**: 
- **Enum_Matanotpend_Status_Pend**: 
- **Enum_Matanotrecipemission_Costshape**: 
- **Enum_Matanotrecipemission_Mode**: 
- **Enum_Matanotreciperesource_Costshape**: 
- **Enum_Matanotreciperesource_Kindof**: 
- **Enum_Matanotreciperesource_Mode**: 
- **Enum_Matanotreciperesource_Pricemode**: 
- **Enum_Matanot_Kindof**: 
- **Enum_Matanot_Lifecycle**: 
- **Enum_Matanot_Origin**: 
- **Enum_Matanot_Pricingmode**: 
- **Enum_Matanot_Status_Of_Voting**: 
- **Enum_Matchsuggestion_Kind**: 
- **Enum_Matchsuggestion_Source**: 
- **Enum_Matchsuggestion_Status**: 
- **Enum_Mesimabetahalich_Lifecycle**: 
- **Enum_Mesimabetahalich_Stipendmode**: 
- **Enum_Message_Via**: 
- **Enum_Mission_Kindof**: 
- **Enum_Negomash_Kindof**: 
- **Enum_Negomash_Proposedby**: 
- **Enum_Negomash_Status**: 
- **Enum_Negopendmission_Proposedby**: 
- **Enum_Negopendmission_Status**: 
- **Enum_Negotiation_Status**: 
- **Enum_Negotiation_Visibility**: 
- **Enum_Nego_Kindof**: 
- **Enum_Openmashaabim_Kindof**: 
- **Enum_Openmashaabim_Lifecycle**: 
- **Enum_Openmashaabim_Source**: 
- **Enum_Openmission_Lifecycle**: 
- **Enum_Openmission_Source**: 
- **Enum_Openmission_Stipendmode**: 
- **Enum_Opportunity_Compensation**: 
- **Enum_Opportunity_Contactpolicy**: 
- **Enum_Opportunity_Feedback**: 
- **Enum_Opportunity_Kind**: 
- **Enum_Opportunity_Source**: 
- **Enum_Opportunity_Status**: 
- **Enum_Opportunity_Trust**: 
- **Enum_Opportunity_Visibility**: 
- **Enum_Order_Deliverypreference**: 
- **Enum_Order_Source**: 
- **Enum_Order_Status**: 
- **Enum_Outreach_Kind**: 
- **Enum_Outreach_Status**: 
- **Enum_Pendm_Stipendmode**: 
- **Enum_Pledge_Status**: 
- **Enum_Plugininstall_State**: 
- **Enum_Plugin_State**: 
- **Enum_Pmash_Kindof**: 
- **Enum_Position_Authortype**: 
- **Enum_Position_Kind**: 
- **Enum_Position_Pole**: 
- **Enum_Pricepoint_Source**: 
- **Enum_Projectplanboard_Origin**: 
- **Enum_Projectplanboard_Status**: 
- **Enum_Projectplanitem_Imp**: 
- **Enum_Projectplanitem_Kind**: 
- **Enum_Projectplanitem_Status**: 
- **Enum_Projectrepo_Provider**: 
- **Enum_Projectrepo_Status**: 
- **Enum_Project_Codelicense**: 
- **Enum_Project_Joinpolicy**: 
- **Enum_Project_Namekind**: 
- **Enum_Project_Restime**: 
- **Enum_Project_Spirit**: 
- **Enum_Project_Stipendpolicy**: 
- **Enum_Project_Supportpage**: 
- **Enum_Project_Timetop**: 
- **Enum_Promotion_Endedreason**: 
- **Enum_Promotion_Kind**: 
- **Enum_Promotion_Status**: 
- **Enum_Providerprofile_Owner_Type**: 
- **Enum_Ratsonmatchjob_Mode**: 
- **Enum_Ratsonproposal_Kind**: 
- **Enum_Ratsonproposal_Pricingtrack**: 
- **Enum_Ratsonproposal_Status_Proposal**: 
- **Enum_Ratsonshare_Role**: 
- **Enum_Ratsonshare_Status_Share**: 
- **Enum_Ratson_Access_Mode**: 
- **Enum_Ratson_Consensusrule**: 
- **Enum_Ratson_Joinkind**: 
- **Enum_Ratson_Partialconsensusfallback**: 
- **Enum_Ratson_Pricingtrack**: 
- **Enum_Ratson_Restime**: 
- **Enum_Ratson_Share_Status**: 
- **Enum_Ratson_Status_Ratson**: 
- **Enum_Ratson_Willingnessmodel**: 
- **Enum_Resourcebooking_Cancelreason**: 
- **Enum_Resourcebooking_Source**: 
- **Enum_Resourcebooking_Status**: 
- **Enum_Rikmaevent_Kind**: 
- **Enum_Rikmaevent_Lifecycle**: 
- **Enum_Rikmaevent_Status**: 
- **Enum_Rikmash_Kindof**: 
- **Enum_Rikmastake_Status**: 
- **Enum_Rosterperiod_State**: 
- **Enum_Sale_Confirmedby**: 
- **Enum_Sale_Holderstatus**: 
- **Enum_Sale_Source**: 
- **Enum_Sheirutfulfillment_Status_Process**: 
- **Enum_Sheirutpend_Source**: 
- **Enum_Sheirut_Pricingtrack**: 
- **Enum_Shiftassignment_Source**: 
- **Enum_Shiftassignment_State**: 
- **Enum_Shiftavailability_Stance**: 
- **Enum_Shiftplan_Fairness**: 
- **Enum_Shiftplan_Lifecycle**: 
- **Enum_Shiftplan_Status**: 
- **Enum_Shift_State**: 
- **Enum_Sitereport_Status**: 
- **Enum_Sitereport_Type**: 
- **Enum_Sitesharecontribution_Des_Status**: 
- **Enum_Sitesharecontribution_Direction**: 
- **Enum_Spacedoc_Kind**: 
- **Enum_Spacedoc_Showto**: 
- **Enum_Sp_Availability**: 
- **Enum_Sp_Granularity**: 
- **Enum_Sp_Kindof**: 
- **Enum_Sp_Offerscope**: 
- **Enum_Stipendpayment_Confirmedby**: 
- **Enum_Stipendpayment_Mode**: 
- **Enum_Stipendpayment_Status**: 
- **Enum_Stipendpledge_Initiatedby**: 
- **Enum_Stipendpledge_Mode**: 
- **Enum_Stipendpledge_Recourse**: 
- **Enum_Stipendpledge_Scope**: 
- **Enum_Stipendpledge_Status**: 
- **Enum_Stipendprogram_Mode**: 
- **Enum_Stipendprogram_Scope**: 
- **Enum_Stipendprogram_Status**: 
- **Enum_Texttranslation_Engine**: 
- **Enum_Texttranslation_Mode**: 
- **Enum_Texttranslation_Quality**: 
- **Enum_Texttranslation_Srclang**: 
- **Enum_Texttranslation_Tgtlang**: 
- **Enum_Tosplit_Planstate**: 
- **Enum_Tosplit_Split_Origin**: 
- **Enum_Tosplit_Trigger**: 
- **Enum_Userspermissionsuser_Autotranslate**: 
- **Enum_Userspermissionsuser_Auto_Created_Via**: 
- **Enum_Userspermissionsuser_Frd**: 
- **Enum_Userspermissionsuser_Lang**: 
- **Enum_Userspermissionsuser_Onboarding_Status**: 
- **Enum_Userspermissionsuser_Onboarding_Track**: 
- **Enum_Vote_Item_Kind**: 
- **PublicationState**: 
</details>

---

## 🛠️ Utility Types (1)

- **Scalars**: `ID: { input: string; output: string; }`, `String: { input: string; output: string; }`, `Boolean: { input: boolean; output: boolean; }`, `Int: { input: number; output: number; }`, `Float: { input: number; output: number; }`, `Date: { input: any; output: any; }`, `DateTime: { input: any; output: any; }`, `I18NLocaleCode: { input: any; output: any; }`, `JSON: { input: any; output: any; }`, `Long: { input: any; output: any; }`, `Upload: { input: any; output: any; }`

---

## File Structure

```
src/
├── generated/
│   ├── graphql.ts              # Auto-generated types (codegen) - 27698 lines
│   ├── index.ts                # Re-export hub
│   └── STRAPI_SCHEMA_REFERENCE.md  # This file (AI agent reference)
├── lib/
│   ├── generated/
│   │   ├── contentTypes.d.ts   # Strapi content type definitions (server-side)
│   │   └── components.d.ts     # Strapi component definitions (server-side)
│   └── types/
│       ├── strapiTypes.ts      # Helper types (StrapiEntity, StrapiCollection, etc.)
│       ├── queryTypes.ts       # Pre-defined query response types
│       ├── validation.ts       # Yup runtime validation schemas
│       ├── chat.ts             # Chat-specific types
│       └── README.md           # Usage documentation
```
