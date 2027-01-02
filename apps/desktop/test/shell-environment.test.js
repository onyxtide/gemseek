import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseShellOutput } from '../lib/shell-environment.js'

test('variables are read from between the marks, past greetings and prompts', () => {
  const output = 'Welcome!\n__gemseek_environment__PATH=/opt/bin:/bin\0KEY=a=b\nc\0SHLVL=2\0__gemseek_environment__logout\n'
  assert.deepEqual(parseShellOutput(output), { PATH: '/opt/bin:/bin', KEY: 'a=b\nc' })
})

test('a shell that printed nothing useful gives no variables', () => {
  assert.equal(parseShellOutput('command not found'), undefined)
})
