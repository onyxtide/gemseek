const MESSAGES = {
  starting: 'Starting gemseek',
  failed: 'gemseek could not start. Quit and open it again. If this keeps happening, open an issue and include the text below.',
  stopped: 'gemseek stopped. Quit and open it again. Your sessions are saved.',
}
const query = new URLSearchParams(location.search)
document.getElementById('message').textContent = MESSAGES[query.get('state')]
document.getElementById('detail').textContent = query.get('detail')
