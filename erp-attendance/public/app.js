(function(){
  function qs(q){return document.querySelector(q)}
  const path = location.pathname.split('/');
  const page = path[1];
  const token = path[2];

  function show(msg){qs('#info') && (qs('#info').innerText = msg)}

  // common small CSS injection for better look
  (function injectStyles(){
    const css = `
      /* subtle dress-pattern transparent background */
      body{font-family:Inter, Arial, sans-serif;min-height:100vh;background-attachment:fixed;
        background-image:
          linear-gradient(135deg,#eef2ff 0%,#ffffff 40%,#fffaf3 100%),
          url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'><g fill='none' stroke='%23c9b0d9' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round' opacity='0.35'><path d='M40 18c-4 0-6 2-6 6v6l-6 8 6 8 6-6 6 6 6-8-6-8v-6c0-4-2-6-6-6z'/></g></svg>");
        background-repeat: repeat, no-repeat;
        background-size: 160px 160px, cover;
        background-blend-mode: overlay;
      }
      .company-header{width:100%;text-align:center;font-weight:700;font-size:20px;color:#0b61d8;margin-bottom:12px}
      .card{max-width:720px;width:100%;margin:20px auto;background:#fff;padding:18px;border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,0.06);direction:rtl}
      .fields{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}
      input, select, textarea{width:100%;box-sizing:border-box;padding:10px;border:1px solid #e2e8f0;border-radius:6px}
      .actions{display:flex;gap:8px;justify-content:center}
      .btn{padding:8px 14px;border-radius:8px;border:none;cursor:pointer}
      .btn.primary{background:#2563eb;color:#fff}
      .btn.danger{background:#ef4444;color:#fff}
      .muted{color:#6b7280;margin-bottom:10px}
      .status{min-height:28px;margin-bottom:8px;color:#065f46}
      .controls{max-width:980px;margin:10px auto 0;padding:0 10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .controls .btn{flex:0 0 auto}
      table{width:100%;border-collapse:collapse;background:#fff;border-radius:6px;overflow:hidden}
      .table-wrap{overflow:auto}
      th,td{padding:8px;border-bottom:1px solid #eef2f7;text-align:right;white-space:nowrap}

      /* Responsive adjustments for mobile */
      @media (max-width:720px){
        .card{max-width:94%;padding:14px;margin:12px}
        .company-header{font-size:18px}
        .actions{flex-direction:column}
        .btn{width:100%}
        .controls{padding:0 8px}
        th,td{padding:10px;font-size:13px}
        .footer-credit{font-size:11px;bottom:4px}
      }
    `;
    const s = document.createElement('style'); s.innerText = css; document.head.appendChild(s);
  })();

  if (page === 'employee') {
    qs('#title').innerText = 'تسجيل حضور/انصراف';
    if (qs('#tokenInfo')) qs('#tokenInfo').innerText = 'رمز الوصول: ' + token;

    // employee input: validate emp_id against server and get token
    function validateEmp(emp_id){
      if (!emp_id) return Promise.reject(new Error('missing'));
      return fetch('/api/employees/validate/'+encodeURIComponent(emp_id)).then(r=>{
        if (!r.ok) return Promise.reject(new Error('not_found'));
        return r.json();
      });
    }

    // employee record display removed per request

    function send(action){
      const input = qs('#emp_input');
      const id = input ? input.value.trim() : '';
      if (!id) return show('يرجى إدخال رقم الموظف');
      // validate id and get token
      validateEmp(id).then(info=>{
        const tokenToUse = info.token;
        const emp_id = info.emp_id;
        const name = info.name || '';
        if (!navigator.geolocation) return show('الموقع غير مدعوم في هذا المتصفح — يجب تفعيل الموقع');
        show('جاري الحصول على الموقع...');
        navigator.geolocation.getCurrentPosition(pos => {
          sendPayload(action, name, emp_id, pos.coords.latitude, pos.coords.longitude, tokenToUse);
        }, (err) => {
          if (err && err.code === err.PERMISSION_DENIED) {
            show('يجب تفعيل مشاركة الموقع لإتمام التسجيل');
            return;
          }
          show('فشل الحصول على الموقع — تأكد من تفعيل الموقع وجرب مرة أخرى');
        }, { enableHighAccuracy:true, timeout:15000 });
      }).catch(()=>{ show('الرقم غير موجود'); });
    }

    function sendPayload(action, name, emp_id, lat, lon, tokenParam){
      // ensure we don't send when lat/lon missing
      if (lat === null || lon === null || lat === undefined || lon === undefined) {
        show('الموقع مطلوب لتسجيل الحضور/الانصراف');
        return;
      }
      const payload = { token: tokenParam || token, action, lat, lon, name, emp_id };
      fetch('/api/check', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)})
        .then(r=>r.json()).then(j=>{
          if (j.ok) show('تم التسجيل: '+action+' - '+(j.ts||''));
          else show('خطأ: '+(j.error||'غير معروف'));
        }).catch(e=>show('خطأ في الاتصال'));
    }

    qs('#in').addEventListener('click', ()=>send('in'));
    qs('#out').addEventListener('click', ()=>send('out'));

    // selection change listener removed (no records shown on employee page)
    // provide simple instant validation feedback
    const empInput = qs('#emp_input');
    if (empInput) {
      empInput.addEventListener('blur', ()=>{
        const id = empInput.value.trim();
        const chk = qs('#emp_check');
        if (!id) { if (chk) chk.innerText=''; return; }
        validateEmp(id).then(info=>{ if (chk) chk.innerText = 'موجود — ' + (info.name||''); }).catch(()=>{ if (chk) chk.innerText = 'الرقم غير موجود'; });
      });
    }

    // admin quick-login field (redirect to admin panel if password correct)
    const goBtn = qs('#go_admin');
    if (goBtn) {
      goBtn.addEventListener('click', ()=>{
        const pass = qs('#admin_pass').value || '';
        fetch('/api/admin/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ password: pass }) })
          .then(r=>r.json()).then(j=>{
            if (j && j.ok && j.token) location.href = '/admin/' + j.token;
            else alert('كلمة المرور غير صحيحة');
          }).catch(()=>alert('خطأ في الاتصال'));
      });
    }
  }

  if (page === 'admin') {
    function renderRows(rows){
      if (!rows.length) return qs('#records').innerText = 'لا توجد سجلات';
      let html = '<table><tr><th>اسم</th><th>رقم الموظف</th><th>الحدث</th><th>التاريخ/الوقت</th><th>اليوم</th><th>موقع</th></tr>';
      const days = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
      rows.forEach(r=>{
        const mapLink = (r.lat && r.lon) ? `<a href="https://www.google.com/maps?q=${r.lat},${r.lon}" target="_blank">عرض</a>` : '';
        let dayName = '';
        try {
          const d = new Date(r.ts);
          dayName = days[d.getDay()] || '';
        } catch (e) { dayName = ''; }
        html += `<tr><td>${r.name||''}</td><td>${r.emp_id||''}</td><td>${r.action}</td><td>${r.ts}</td><td>${dayName}</td><td>${r.lat||''} ${r.lon||''} ${mapLink}</td></tr>`;
      });
      html += '</table>';
      qs('#records').innerHTML = html;
    }

    function loadRecords(){
      fetch('/api/records/'+token).then(r=>r.json()).then(rows=>{
        if (rows.error) { qs('#records').innerText = 'خطأ: '+rows.error; return; }
        renderRows(rows);
      }).catch(e=>qs('#records').innerText = 'خطأ في جلب البيانات');
    }
    loadRecords();

    qs('#download').addEventListener('click', ()=>{
      fetch('/api/export/'+token).then(r=>{
        if (!r.ok) throw new Error('export failed');
        return r.blob();
      }).then(blob=>{
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'attendance.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      }).catch(e=>alert('فشل التحميل'));
    });

    // clear all attendance records (admin)
    const clearBtn = qs('#clear_records');
    if (clearBtn) {
      clearBtn.addEventListener('click', ()=>{
        if (!confirm('هل تواصل حذف جميع السجلات والبدء من جديد؟ هذه العملية لا يمكن التراجع عنها.')) return;
        fetch('/api/attendance/clear/'+token, { method: 'POST' }).then(r=>r.json()).then(j=>{
          if (j && j.ok) { alert('تم مسح السجلات'); loadRecords(); }
          else alert('فشل الحذف: '+(j && j.error ? j.error : 'خطأ'));
        }).catch(()=>alert('خطأ في الاتصال'));
      });
    }

    // Admin: load and manage employees
    function loadAdminEmployees(){
      fetch('/api/employees/'+token).then(r=>r.json()).then(list=>{
        if (list.error) return qs('#employees_list').innerText = 'خطأ: '+list.error;
        if (!list.length) return qs('#employees_list').innerText = 'لا يوجد موظفين';
        let html = '<table><tr><th>الاسم</th><th>رقم الموظف</th><th>توكن</th><th>إجراءات</th></tr>';
        list.forEach(e=>{
          html += `<tr><td>${e.name}</td><td>${e.emp_id}</td><td>${e.token}</td><td><button class="btn small" data-emp="${e.emp_id}">حذف</button></td></tr>`;
        });
        html += '</table>';
        qs('#employees_list').innerHTML = html;
        qs('#employees_list').querySelectorAll('button[data-emp]').forEach(b=>{
          b.addEventListener('click', ()=>{
            const emp = b.getAttribute('data-emp');
            if (!confirm('حذف الموظف '+emp+'؟')) return;
            fetch('/api/employees/'+token+'/'+emp, { method: 'DELETE' }).then(r=>r.json()).then(j=>{
              if (j.ok) loadAdminEmployees(); else alert('فشل الحذف');
            }).catch(()=>alert('فشل الحذف'));
          });
        });
      }).catch(e=>qs('#employees_list').innerText = 'خطأ في جلب الموظفين');
    }
    loadAdminEmployees();

    qs('#add_emp').addEventListener('click', ()=>{
      const name = qs('#new_name').value.trim();
      const emp_id = qs('#new_emp_id').value.trim();
      if (!name || !emp_id) { qs('#add_result').innerText = 'الرجاء إدخال الاسم ورقم الموظف'; return; }
      fetch('/api/employees/'+token, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, emp_id }) }).then(r=>r.json()).then(j=>{
        if (j.ok) { qs('#add_result').innerText = 'مضاف، التوكن: '+j.token; qs('#new_name').value=''; qs('#new_emp_id').value=''; loadAdminEmployees(); }
        else qs('#add_result').innerText = 'فشل: '+(j.error||'');
      }).catch(()=>qs('#add_result').innerText = 'فشل الاتصال');
    });
  }
})();