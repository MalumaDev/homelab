// In the browser, Zod parses without compiling code: its compiler's `Function('')` probe would break the
// content security policy, which allows no `eval` (decision-22 point 5). Zod reads the setting when a schema
// is made, so this module is the client's first import.
import { config } from 'zod'

config({ jitless: true })
