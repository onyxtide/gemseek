/**
 * Lists the folder gemseek was started in as a workspace in the app.
 *
 * Without this the browser opens with no folder chosen, and the harness
 * creates one under its own name in the Documents folder.
 * @module gemseek/plugins/launch-workspace
 */
import z from '@deepseek-ai/schemastery'

export const name = 'gemseek-launch-workspace'
export const inject = ['workspaceRegistry']
export const Config = z.object({
  /** Absolute path of an existing folder. */
  directory: z.string().required(),
})

/** Registers the folder. Doing it again on the next start changes nothing. */
export async function apply(ctx, { directory }) {
  await ctx.workspaceRegistry.create(directory)
}
