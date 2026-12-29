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
feedback.addEventListener('submit', event => {
  if (!validatePhotos()) event.preventDefault();
});
