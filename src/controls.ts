type Request = (args: Record<string,unknown>)=>Promise<any>;
export function controls(request:Request, notify:(text:string,error?:boolean)=>void){
 let checking=false;
 async function check(manual:boolean){
  if(checking)return;
  checking=true;
  if(manual)notify('正在检查 GitHub 正式版…');
  try{
    const info=await request({action:'check'});
    if(!info.available){if(manual)notify('当前已是最新版本');return}
    if(document.querySelector('.update-box'))return;
    const dialog=document.createElement('dialog');dialog.className='update-box';
    dialog.innerHTML='<h3></h3><p></p><button>稍后提醒</button><button>更新到最新版</button>';
    dialog.querySelector('h3')!.textContent='Lumina · 流光绘境 v'+info.version;
    dialog.querySelector('p')!.textContent=info.notes;
    const [later,install]=dialog.querySelectorAll('button');
    later.onclick=()=>dialog.close();
    install.onclick=async()=>{
      install.disabled=true;install.textContent='正在下载与校验…';
      try{
        await request({action:'update',id:info.version});
        dialog.querySelector('p')!.textContent='更新完成，请重新启动 Antigravity 载入新版本。';
        install.remove();later.textContent='知道了';
      }catch(e){install.disabled=false;install.textContent='重试';dialog.querySelector('p')!.textContent=String(e)}
    };
    dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
  }catch(e){if(manual)notify(String(e),true)}
  finally{checking=false}
 }
 return check;
}
