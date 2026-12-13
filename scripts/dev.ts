import { resolve } from 'node:path'

const root = resolve(import.meta.dir, '..')
const commands = [
  [process.execPath, '--watch', resolve(root, 'server/index.ts')],
  ['node', resolve(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1'],
]
const children = commands.map((command) =>
  Bun.spawn(command, { cwd: root, stdout: 'inherit', stderr: 'inherit', stdin: 'inherit' }))

function stop() {
  children.forEach((child) => { if (child.exitCode === null) child.kill() })
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)
const exitCode = await Promise.race(children.map((child) => child.exited))
stop()
await Promise.all(children.map((child) => child.exited))
process.exitCode = exitCode
