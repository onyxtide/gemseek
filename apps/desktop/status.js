const MESSAGES = {
  starting: 'Starting gemseek',
  failed: 'gemseek could not start. Quit and open it again. If this keeps happening, open an issue and include the text below.',
  stopped: 'gemseek stopped. Quit and open it again. Your sessions are saved.',
}
const SLOW_START_MS = 10_000

const query = new URLSearchParams(location.search)
const message = document.getElementById('message')
message.textContent = MESSAGES[query.get('state')]
if (query.get('state') === 'starting') {
  setTimeout(() => { message.textContent = 'Starting gemseek. The first start can take a few minutes.' }, SLOW_START_MS)
}
document.getElementById('detail').textContent = query.get('detail')
