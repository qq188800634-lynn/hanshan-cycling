(() => {
  const root=document.querySelector('[data-bike-lab]');
  if(!root) return;
  const q=(p)=>root.querySelector(p), all=(p)=>[...root.querySelectorAll(p)];
  const quick=q('[data-quick]'), quickName=q('[data-quick-name]'),quickDesc=q('[data-quick-desc]');
  const flat=q('[data-flat]'), three=q('[data-three]'), flatButton=q('[data-diagram]'), threeButton=q('[data-load3d]'), tools=q('[data-three-tools]'), status=q('[data-lab-status]'), slider=q('[data-explode]');
  let selected='frame', viewer=null, pending=false, explicitlySelected=false;
  function select(id, explicit=true){
    if(!id || !q('[data-description="'+id+'"]'))return;
    selected=id;
    if(explicit)explicitlySelected=true;
    all('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===id)));
    all('[data-description]').forEach(p=>p.hidden=p.dataset.description!==id);
    all('[data-ink]').forEach(g=>g.classList.toggle('is-selected',g.dataset.ink===id));
    const description=q('[data-description="'+id+'"]');
    quickName.textContent=description.querySelector('h3').textContent;
    quickDesc.textContent=description.querySelector('p:last-child').textContent;
    if(explicitlySelected)viewer?.select(id);
  }
  function mode(enable, hint){
    flat.hidden=enable;quick.hidden=enable;three.hidden=!enable;tools.hidden=!enable;
    flatButton.setAttribute('aria-pressed',String(!enable));threeButton.setAttribute('aria-pressed',String(enable));
    status.textContent=hint||(enable?(viewer?.software?'轻量 3D 线框：可拖动、缩放和拆解。':'拖动旋转，滚轮或双指缩放。点击 3D 部件查看说明。'):'点击数字查看部件说明。');
    if(enable)viewer?.activate();
  }
  all('[data-part]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.part)));
  flatButton.addEventListener('click',()=>mode(false));
  threeButton.addEventListener('click',async()=>{
    if(pending)return;
    if(viewer){mode(true);return;}
    pending=true;threeButton.disabled=true;
    status.textContent='正在加载 3D 模型，仍可查看图解。';
    try{
      const module=await import(root.dataset.viewer);
      mode(true);
      viewer=module.makeViewer(three,select,()=>{
        viewer?.dispose();viewer=null;slider.value='0';
        mode(false,'3D 显示已中断，仍可使用图解模式。');
      });
      if(explicitlySelected)viewer.select(selected);mode(true);
    }catch(error){
      three.querySelector('canvas')?.remove();
      mode(false,'当前浏览器未能打开 3D，图解和中文说明仍可使用。');
    }finally{pending=false;threeButton.disabled=false;}
  });
  slider.addEventListener('input',()=>viewer?.explode(Number(slider.value)/100));
  all('[data-rotate]').forEach(b=>b.addEventListener('click',()=>viewer?.rotate(Number(b.dataset.rotate))));
  q('[data-reset]').addEventListener('click',()=>{slider.value='0';viewer?.reset();});
  select(selected,false);
})();
