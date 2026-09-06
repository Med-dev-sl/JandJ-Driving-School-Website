document.addEventListener('DOMContentLoaded',()=>{
  const input=document.getElementById('id_photo');
  const preview=document.getElementById('photo-preview');
  const wrapper=document.getElementById('photo-preview-wrapper');
  if(!input) return;
  input.addEventListener('change', e=>{
    const file=e.target.files[0];
    if(!file) return;
    if(file.size>5*1024*1024){ alert('File too large. Max 5MB.'); input.value=''; return; }
    const url=URL.createObjectURL(file);
    if(preview.tagName==='IMG'){ preview.src=url; } else {
      const img=document.createElement('img');
      img.src=url; img.className='profile-photo'; img.id='photo-preview';
      preview.replaceWith(img);
    }
  });
});