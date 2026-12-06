const form=document.querySelector('#franchise-form');
const endpoint='https://script.google.com/macros/s/AKfycbyKqm5LJB-bOPCaTW-lQN20X1CWgGy3r1vLQ3vbZ82ANfYe99ibLe9gm64pVN6qKWa4/exec';
const status=form.querySelector('.form-status'),button=form.querySelector('button');
const connectionVerified=true;
form.addEventListener('submit',async e=>{e.preventDefault();if(!form.reportValidity())return;if(!endpoint||!connectionVerified){status.textContent='상담 접수 연결을 준비하고 있습니다. 잠시 후 다시 이용해 주세요.';return}button.disabled=true;status.textContent='상담 신청을 전송하고 있습니다.';try{const data=new URLSearchParams(new FormData(form));const response=await fetch(endpoint,{method:'POST',body:data});const result=await response.json();if(!response.ok||!result.ok)throw new Error('save failed');form.reset();status.textContent='상담 신청이 접수되었습니다. 확인 후 연락드리겠습니다.'}catch(error){status.textContent='접수 결과를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.'}finally{button.disabled=false}});
