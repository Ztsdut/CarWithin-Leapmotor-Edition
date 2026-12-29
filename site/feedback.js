const feedback = document.querySelector('#feedback form');
const photos = [...feedback.querySelectorAll('input[type=file]')];
function validatePhotos() {
  const files = photos.flatMap(input => [...input.files]);
  const invalid = files.some(file => !['image/jpeg', 'image/png'].includes(file.type));
  const total = files.reduce((bytes, file) => bytes + file.size, 0);
  const error = invalid ? '请选择 JPG 或 PNG 图片。' :
    total > 10000000 ? '图片合计超过 10 MB，请压缩或减少图片。' : '';
  feedback.querySelector('[role=alert]').textContent = error;
  feedback.querySelector('button').disabled = !!error;
  return !error;
}
photos.forEach(input => input.addEventListener('change', validatePhotos));
const endpoint = feedback.dataset.endpoint;
const delivery = document.getElementById('delivery');
const submitFeedback = feedback.querySelector('button');
submitFeedback.disabled = false;
if (endpoint) {
  feedback.querySelector('fieldset').hidden = false;
  submitFeedback.textContent = '提交反馈';
  delivery.textContent = '反馈和图片将通过网易邮箱转发给项目维护者。';
}
feedback.addEventListener('submit', async event => {
  event.preventDefault();
  if (!validatePhotos()) return;
  const data = new FormData(feedback);
  if (!data.get('message').trim()) {
    delivery.textContent = '请填写反馈内容。';
    return;
  }
  if (!endpoint) {
    const body = ['车型及版本：' + data.get('设备'), '回复邮箱：' + data.get('email'), '', data.get('message')].join('\r\n');
    location.href = 'mailto:carplay2leapmotor@163.com?subject=' + encodeURIComponent('CarWithin 零跑专属版 · 用户反馈') + '&body=' + encodeURIComponent(body);
    return;
  }
  submitFeedback.disabled = true;
  delivery.textContent = '发送中…';
  try {
    const result = await fetch(endpoint, {method:'POST', body:data, credentials:'omit', signal:AbortSignal.timeout(60000)});
    if (!result.ok || (await result.json()).ok !== true) throw new Error();
    delivery.textContent = '邮件服务器已接收反馈，谢谢！';
    feedback.reset();
  } catch {
    delivery.textContent = '未能确认发送结果。请通过上方邮箱直接发送反馈。';
  } finally {
    submitFeedback.disabled = false;
  }
});
