const form=document.querySelector('#opr-form');
const statusBox=document.querySelector('#status');
const pdfButton=document.querySelector('#submit-button');
const reportButton=document.querySelector('#report-only-button');
const fields={meetingName:form.elements.meetingName,date:form.elements.date,startTime:form.elements.startTime,endTime:form.elements.endTime,place:form.elements.place,participants:form.elements.participants,summary:form.elements.summary};
const requiredPhotos=[null,null,null,null];
let extraPhotos=[];
let extraUrls=[];
const archiveList=document.querySelector('#archive-list');
const archiveStatus=document.querySelector('#archive-status');
const orange=[244,119,33], dark=[55,45,38], pale=[255,242,230], gray=[112,101,91];

const today=new Date();fields.date.value=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
function updateCount(){document.querySelector('#record-count').textContent=extraPhotos.length?extraPhotos.length+' gambar dipilih':'Belum ada gambar'}
function showRequiredPhoto(input,index){
  const file=input.files?.[0],slot=input.closest('.photo-slot'),prompt=slot.querySelector('.upload-prompt'),preview=slot.querySelector('.upload-preview');
  preview.replaceChildren();requiredPhotos[index]=null;
  if(!file){prompt.textContent='＋ Pilih gambar';return}
  if(file.size>12*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){input.value='';prompt.textContent=file.size>12*1024*1024?'Maksimum 12 MB':'Format tidak disokong';return}
  requiredPhotos[index]=file;prompt.textContent=file.name;
  const img=document.createElement('img');img.src=URL.createObjectURL(file);img.alt='Gambar '+(index+1);preview.append(img);
}
document.querySelectorAll('[data-photo]').forEach(input=>input.addEventListener('change',()=>showRequiredPhoto(input,Number(input.dataset.photo))));
const extraInput=document.querySelector('#record-photos');
document.querySelector('#add-records').addEventListener('click',()=>extraInput.click());
extraInput.addEventListener('change',()=>{
  const incoming=[...extraInput.files];
  for(const file of incoming){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){statusBox.textContent='Satu gambar tambahan tidak ditambah: gunakan JPG, PNG atau WebP sehingga 12 MB setiap satu.';statusBox.className='error';continue}
    extraPhotos.push(file);extraUrls.push(URL.createObjectURL(file));
  }
  extraInput.value='';renderExtraPhotos();updateCount();
});
function renderExtraPhotos(){
  const list=document.querySelector('#record-list');list.replaceChildren();
  if(!extraPhotos.length){const empty=document.createElement('div');empty.className='record-empty';empty.append('＋');const text=document.createElement('span');text.textContent='Gambar tambahan yang dipilih akan dipaparkan di sini.';empty.append(text);list.append(empty);return}
  extraPhotos.forEach((file,index)=>{const item=document.createElement('div');item.className='record-thumb';const img=document.createElement('img');img.src=extraUrls[index];img.alt='Catatan setiausaha agung '+(index+1);const name=document.createElement('span');name.textContent=file.name;const remove=document.createElement('button');remove.type='button';remove.setAttribute('aria-label','Buang '+file.name);remove.textContent='×';remove.addEventListener('click',()=>{URL.revokeObjectURL(extraUrls[index]);extraPhotos.splice(index,1);extraUrls.splice(index,1);renderExtraPhotos();updateCount()});item.append(img,name,remove);list.append(item)});
}
function validateEndTime(){
  const start=fields.startTime.value,end=fields.endTime.value;
  fields.endTime.setCustomValidity(start&&end&&end<start?'Masa tamat mesti selepas masa mula.':'');
}
fields.startTime.addEventListener('input',validateEndTime);
fields.endTime.addEventListener('input',validateEndTime);

function imageAsJpeg(file){
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Tidak dapat membaca salah satu gambar.'));reader.onload=()=>{const image=new Image();image.onerror=()=>reject(new Error('Format gambar tidak dapat dibaca.'));image.onload=()=>{const scale=Math.min(1,1400/Math.max(image.width,image.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.76))};image.src=reader.result};reader.readAsDataURL(file)});
}
function addContained(doc,data,x,y,w,h){const dim=doc.getImageProperties(data),scale=Math.min(w/dim.width,h/dim.height),iw=dim.width*scale,ih=dim.height*scale;doc.addImage(data,'JPEG',x+(w-iw)/2,y+(h-ih)/2,iw,ih,undefined,'FAST')}
function addSectionTitle(doc,title,y){doc.setFillColor(...pale);doc.setDrawColor(225,210,196);doc.rect(14,y,182,7,'FD');doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(...dark);doc.text(title,105,y+4.8,{align:'center'})}
function makePdf(v,mainPhotos,recordPhotos){
  const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true}),left=14,right=196;
  doc.setDrawColor(225,210,196);doc.setLineWidth(.35);doc.roundedRect(9,9,192,279,2,2);
  const logo=document.querySelector('.crest');doc.addImage(logo,'PNG',15,13,18,25,undefined,'FAST');
  doc.setTextColor(...orange);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text('SEKOLAH MENENGAH SAINS TUANKU JAAFAR',39,21);
  doc.setTextColor(...dark);doc.setFontSize(19);doc.text('REKOD MESYUARAT',39,31);
  doc.setFillColor(...orange);doc.roundedRect(left,42,182,11,1.5,1.5,'F');doc.setTextColor(255,255,255);doc.setFontSize(13);doc.text('LAPORAN OPR',105,49.3,{align:'center'});
  addSectionTitle(doc,'MAKLUMAT MESYUARAT',58);
  const rows=[['NAMA MESYUARAT',v.meetingName],['TARIKH',formatDate(v.date)],['MASA',v.startTime+' – '+v.endTime],['TEMPAT',v.place],['PIHAK TERLIBAT',v.participants],['RUMUSAN',v.summary]];
  let y=68;const labelW=42;
  for(const [label,value] of rows){doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(...dark);const lines=doc.splitTextToSize(value||'—',right-left-labelW-6);const h=Math.max(label==='RUMUSAN'?24:label==='PIHAK TERLIBAT'?17:9,lines.length*4+3);doc.setDrawColor(225,210,196);doc.rect(left,y,right-left,h);doc.line(left+labelW,y,left+labelW,y+h);doc.text(label,left+2,y+5.5);doc.setFont('helvetica','normal');doc.text(lines,left+labelW+3,y+5.5,{lineHeightFactor:1.2});y+=h}
  const photosY=Math.max(y+5,143);addSectionTitle(doc,'GAMBAR MESYUARAT (4 GAMBAR WAJIB)',photosY);
  const boxY=photosY+9,boxW=87,boxH=32,positions=[[left,boxY],[109,boxY],[left,boxY+35],[109,boxY+35]];
  positions.forEach(([x,py],i)=>{doc.setDrawColor(203,187,171);doc.rect(x,py,boxW,boxH);addContained(doc,mainPhotos[i],x+1,py+1,boxW-2,boxH-6);doc.setFillColor(255,249,242);doc.rect(x,py+boxH-5,boxW,5,'F');doc.setTextColor(...dark);doc.setFont('helvetica','bold');doc.setFontSize(7);doc.text('GAMBAR '+(i+1),x+boxW/2,py+boxH-1.5,{align:'center'})});
  const sigY=boxY+73,sigH=37,col=(right-left)/3;doc.setDrawColor(170,153,139);doc.rect(left,sigY,right-left,sigH);
  const titles=['SETIAUSAHA AGUNG','GURU PENASIHAT PENGAWAS','PENOLONG KANAN HAL EHWAL MURID'];
  for(let i=0;i<3;i++){const x=left+i*col;if(i)doc.line(x,sigY,x,sigY+sigH);doc.setFillColor(...pale);doc.rect(x,sigY,col,10,'F');doc.setFont('helvetica','bold');doc.setFontSize(i===2?6:7);doc.setTextColor(...dark);doc.text(doc.splitTextToSize(titles[i],col-3),x+col/2,sigY+3.5,{align:'center',lineHeightFactor:1.05});doc.setFont('helvetica','normal');doc.setFontSize(6.5);doc.text('Tandatangan:',x+2,sigY+17);doc.line(x+2,sigY+22,x+col-2,sigY+22);doc.text('Nama / Tarikh:',x+2,sigY+30)}
  if(recordPhotos.length){
    const perPage=4;for(let start=0;start<recordPhotos.length;start+=perPage){doc.addPage();doc.setDrawColor(225,210,196);doc.roundedRect(9,9,192,279,2,2);doc.setFillColor(...orange);doc.roundedRect(left,15,182,12,1.5,1.5,'F');doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text('CATATAN SETIAUSAHA AGUNG',105,23,{align:'center'});doc.setTextColor(...gray);doc.setFontSize(8);doc.setFont('helvetica','normal');doc.text(v.meetingName+' · '+formatDate(v.date),105,33,{align:'center'});
      const list=recordPhotos.slice(start,start+perPage),pos=[[left,42],[109,42],[left,154],[109,154]];list.forEach((img,j)=>{const [x,py]=pos[j],n=start+j;doc.setDrawColor(203,187,171);doc.rect(x,py,boxW,101);addContained(doc,img,x+2,py+2,boxW-4,95);doc.setFillColor(255,249,242);doc.rect(x,py+94,boxW,7,'F');doc.setTextColor(...dark);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text('REKOD '+(n+1),x+boxW/2,py+99,{align:'center'})});}
  }
  return doc;
}
function formatDate(value){if(!value)return '';const [y,m,d]=value.split('-');return d+'/'+m+'/'+y}
function safeFilePart(value){return String(value||'Mesyuarat').normalize('NFKD').replace(/[^\p{L}\p{N}-]+/gu,'-').replace(/^-|-$/g,'').slice(0,60)||'Mesyuarat'}
function mondayForIso(value){const date=new Date(String(value).slice(0,10)+'T00:00:00Z');date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));return date}
function isoUtc(date){return date.getUTCFullYear()+'-'+String(date.getUTCMonth()+1).padStart(2,'0')+'-'+String(date.getUTCDate()).padStart(2,'0')}
function archiveButton(label,className){const b=document.createElement('button');b.type='button';b.className=className;b.textContent=label;return b}
async function fetchPdf(recordId){const r=await fetch('/.netlify/functions/download-opr?recordId='+encodeURIComponent(recordId));if(!r.ok)throw new Error('Muat turun PDF gagal.');return r.blob()}
async function downloadRecord(record,b){b.disabled=true;try{const blob=await fetchPdf(record.id),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='OPR-Mesyuarat-'+record.tarikh+'-'+safeFilePart(record.nama_warden)+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){archiveStatus.textContent=e.message;archiveStatus.classList.add('error')}finally{b.disabled=false}}
async function downloadWeek(group,b){if(!window.JSZip){archiveStatus.textContent='Pustaka ZIP belum tersedia.';return}b.disabled=true;try{const zip=new window.JSZip();for(const r of group.records)zip.file('OPR-'+r.tarikh+'-'+safeFilePart(r.nama_warden)+'.pdf',await fetchPdf(r.id));const blob=await zip.generateAsync({type:'blob'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='OPR-Minggu-'+group.start+'-hingga-'+group.end+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}catch(e){archiveStatus.textContent=e.message;archiveStatus.classList.add('error')}finally{b.disabled=false}}
function renderArchive(records){archiveList.replaceChildren();if(!records.length){const empty=document.createElement('div');empty.className='archive-empty';empty.textContent='Belum ada OPR terdahulu untuk dipaparkan.';archiveList.append(empty);return}const groups=new Map();records.forEach(record=>{const start=mondayForIso(record.tarikh),key=isoUtc(start),end=new Date(start);end.setUTCDate(end.getUTCDate()+6);if(!groups.has(key))groups.set(key,{start:key,end:isoUtc(end),records:[]});groups.get(key).records.push(record)});for(const group of groups.values()){const section=document.createElement('section');section.className='archive-week';const head=document.createElement('div');head.className='week-heading';const title=document.createElement('h3');title.textContent='Minggu '+formatDate(group.start)+' hingga '+formatDate(group.end);const zip=archiveButton('Muat turun ZIP minggu','week-zip-button');zip.addEventListener('click',()=>downloadWeek(group,zip));head.append(title,zip);const list=document.createElement('ul');list.className='week-records';group.records.forEach(record=>{const li=document.createElement('li');li.className='week-record';const meta=document.createElement('div');meta.className='record-meta';const name=document.createElement('span');name.className='record-name';name.textContent=record.nama_warden||'Mesyuarat';const date=document.createElement('span');date.className='record-date';date.textContent=formatDate(record.tarikh);meta.append(name,date);const dl=archiveButton('Muat turun PDF','download-button');dl.addEventListener('click',()=>downloadRecord(record,dl));li.append(meta,dl);list.append(li)});section.append(head,list);archiveList.append(section)}}
async function loadArchive(){archiveStatus.textContent='Memuatkan arkib OPR…';archiveStatus.classList.remove('error');try{const r=await fetch('/.netlify/functions/list-oprs');if(r.status===503){archiveStatus.textContent='Arkib belum disambungkan. Pentadbir perlu menyemak tetapan Apps Script di Netlify.';archiveList.replaceChildren();return}const result=await r.json();if(!r.ok)throw new Error(result.error||'Tidak dapat memuatkan arkib.');renderArchive(result.records||[]);archiveStatus.textContent=(result.records||[]).length+' OPR dalam arkib.'}catch(e){archiveStatus.textContent='Arkib tidak dapat dimuatkan. '+(e.message||'Cuba muat semula.');archiveStatus.classList.add('error')}}
document.querySelector('#refresh-archive').addEventListener('click',loadArchive);

async function submitReport(payload){
  const response=await fetch('/.netlify/functions/submit-opr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  const result=await response.json();
  if(!response.ok||!result.ok)throw new Error(result.error||'Tidak dapat menyimpan laporan.');
  return result;
}

form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(pdfButton.disabled)return;
  statusBox.textContent='';statusBox.className='';
  const withoutOpr=event.submitter===reportButton;
  if(withoutOpr){
    validateEndTime();
    if(!Object.values(fields).every(input=>input.reportValidity()))return;
  }
  if(!withoutOpr&&requiredPhotos.some(photo=>!photo)){statusBox.textContent='Sila pilih empat gambar wajib dahulu.';statusBox.className='error';return}
  if(fields.endTime.value<fields.startTime.value){statusBox.textContent='Masa tamat mesti selepas masa mula.';statusBox.className='error';return}
  const activeButton=withoutOpr?reportButton:pdfButton;
  pdfButton.disabled=true;reportButton.disabled=true;activeButton.classList.add('loading');let downloaded=false;
  try{
    const v=Object.fromEntries(Object.entries(fields).map(([k,input])=>[k,input.value.trim()]));
    if(withoutOpr){
      statusBox.textContent='Menghantar laporan ke Google Sheets…';
      await submitReport({reportOnly:true,warden:v.meetingName,date:v.date,time:v.startTime,endTime:v.endTime,place:v.place,participants:v.participants,notes:v.summary});
      statusBox.textContent='Laporan berjaya disimpan ke Google Sheets tanpa OPR.';statusBox.className='success';return;
    }
    const [main,records]=await Promise.all([Promise.all(requiredPhotos.map(imageAsJpeg)),Promise.all(extraPhotos.map(imageAsJpeg))]);
    const pdf=makePdf(v,main,records),blob=pdf.output('blob'),filename='OPR-Mesyuarat-'+v.date+'-'+safeFilePart(v.meetingName)+'.pdf';
    pdf.save(filename);downloaded=true;
    if(blob.size>4_400_000){statusBox.textContent='PDF telah dimuat turun. Saiznya melebihi had arkib dalam talian; simpan fail PDF ini secara manual.';statusBox.className='error';return}
    statusBox.textContent='PDF dimuat turun. Menyimpan rekod ke Google Drive…';
    const pdfBase64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('Tidak dapat menyediakan fail PDF.'));reader.readAsDataURL(blob)});
    const result=await submitReport({warden:v.meetingName.slice(0,120),date:v.date,time:v.startTime,place:v.place.slice(0,120),notes:v.summary.slice(0,1800),pdfBase64});
    statusBox.textContent='OPR berjaya disimpan dalam folder Google Drive: '+result.monthFolder;statusBox.className='success';await loadArchive();
  }catch(error){statusBox.textContent=downloaded?'PDF telah dimuat turun tetapi penyimpanan arkib gagal: '+(error.message||'Sila cuba lagi.'):error.message||'Ralat berlaku. Sila cuba lagi.';statusBox.className='error'}finally{pdfButton.disabled=false;reportButton.disabled=false;activeButton.classList.remove('loading')}
});
loadArchive();
