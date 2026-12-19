import { writable } from 'svelte/store'
import { buildValidator } from './validate.js'

/**
 * @returns {[{ subscribe: import('svelte/store').Readable<{ dirty: boolean, valid: boolean, message?: any }>['subscribe'] }, (node: any, binding: any) => { update(value: any): void }]}
 */
export function createFieldValidator(...validators) {
    const { subscribe, set } = writable(/** @type {{ dirty: boolean, valid: boolean, message?: any }} */ ({ dirty: false, valid: false, message: null }))
    const validator = buildValidator(validators)

    function action(node, binding) {
        function validate(value, dirty) {
            const result = validator(value, dirty)
            set(result)
        }

        validate(binding, false)

        return {
            update(value) {
                validate(value, true)
            }
        }
    }

    return [{ subscribe }, action]
}