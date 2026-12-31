const feedback = document.querySelector('#feedback form');
const fileInput = feedback.querySelector('#logfile');
const removeLog = feedback.querySelector('#remove-log');
const excerpt = feedback.querySelector('#excerpt');
const preview = excerpt.querySelector('textarea');
const hint = feedback.querySelector('#loghint');
const delivery = feedback.querySelector('#delivery');
const submitFeedback = feedback.querySelector('[type=submit]');
const error = feedback.querySelector('[role=alert]');
let attachment = null;
let generation = 0;
let loading = false;
let sending = false;

function clearLog() {
  generation++;
  fileInput.value = preview.value = hint.textContent = error.textContent = '';
  excerpt.hidden = removeLog.hidden = true;
  attachment = null;
  loading = false;
  submitFeedback.disabled = sending;
}
clearLog();
removeLog.addEventListener('click', clearLog);

// Check support without sending any file or form fields to the relay.
async function supportsLogs() {
  try {
    const response = await fetch(feedback.action, {
      method: 'OPTIONS', credentials: 'omit', signal: AbortSignal.timeout(5000)
    });
    return response.ok && response.headers.get('X-CarWithin-Logs') === '1';
  } catch { return false; }
}

// iOS can grey out .log files when a MIME filter is set. Check after selection.
fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return clearLog();
  const ticket = ++generation;
  loading = submitFeedback.disabled = true;
  removeLog.hidden = false;
  excerpt.hidden = true;
  attachment = null;
  preview.value = error.textContent = delivery.textContent = '';
  hint.textContent = '正在本机检查日志…';
  try {
    if (!/\.(log|txt)$/i.test(file.name)) throw Error('请选择 .log 或 .txt 日志。');
    if (!file.size || file.size > 10000000) throw Error('文件为空或超过 10 MB。');
    let text;
    try { text = new TextDecoder('utf-8', {fatal:true}).decode(await file.arrayBuffer()); }
    catch { throw Error('无法读取，请重新导出 UTF-8 文本日志。'); }
    if (!text.trim() || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text) || /-----BEGIN [^\n]*PRIVATE KEY-----/.test(text))
      throw Error('文件为空、含非文本数据或私钥，请检查后再选择。');
    const full = await supportsLogs();
    if (ticket !== generation) return;
    if (full) {
      attachment = file;
      hint.textContent = '将以附件发送完整日志。请确认文件已去除敏感信息。';
    } else {
      preview.value = Array.from(text.slice(-6000)).slice(-3000).join('').replace(/^[\uDC00-\uDFFF]/,'');
      preview.maxLength = 6000;
      excerpt.hidden = false;
      hint.textContent = '当前无法发送完整附件。仅发送下方预览内容（最多取末尾 3000 字），请核对或删改后再提交。';
    }
  } catch (e) {
    if (ticket !== generation) return;
    hint.textContent = '';
    error.textContent = e.message + ' 也可以移除日志后只发送文字。';
  } finally {
    if (ticket === generation) {
      loading = false;
      submitFeedback.disabled = !!error.textContent;
    }
  }
});

feedback.addEventListener('submit', async event => {
  event.preventDefault();
  if (loading || sending || error.textContent) return;
  const data = new FormData(feedback);
  let message = data.get('message').trim();
  if (!message) { delivery.textContent = '请填写反馈内容。'; return; }
  if (attachment) data.append('attachment', attachment, 'CarWithin.' + attachment.name.split('.').pop().toLowerCase());
  if (!excerpt.hidden && preview.value.trim()) {
    message += '\n\n--- 诊断日志摘录 ---\n' + preview.value.trim();
    const excess = Array.from(message).length - 4000;
    if (excess > 0) { delivery.textContent = '反馈和日志摘录合计过长，请再删减 ' + excess + ' 字。'; return; }
    data.set('message', message);
  }
  sending = true;
  const fields = [...feedback.querySelectorAll('input, textarea, button')];
  fields.forEach(field => field.disabled = true);
  delivery.textContent = '发送中…';
  try {
    const result = await fetch(feedback.action, {method:'POST', body:data, credentials:'omit', signal:AbortSignal.timeout(60000)});
    if ([400, 413, 429].includes(result.status)) {
      delivery.textContent = result.status === 429 ? '反馈较多，请稍后重试或直接发送邮件。' : '请检查反馈内容和日志格式、大小后重试。';
      return;
    }
    if (!result.ok || (await result.json()).ok !== true) throw new Error();
    feedback.reset();
    clearLog();
    delivery.textContent = '邮件服务器已接收反馈，谢谢！';
  } catch {
    delivery.textContent = '未能确认发送结果。请通过上方邮箱直接发送反馈。';
  } finally {
    sending = false;
    fields.forEach(field => field.disabled = false);
  }
});
