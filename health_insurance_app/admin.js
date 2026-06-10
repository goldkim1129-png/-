document.addEventListener('DOMContentLoaded', () => {
  const uploadBtn = document.getElementById('uploadBtn');
  const fileInput = document.getElementById('excelFile');
  const pwdInput = document.getElementById('adminPwd');
  const statusMsg = document.getElementById('statusMsg');

  uploadBtn.addEventListener('click', () => {
    const file = fileInput.files[0];
    const password = pwdInput.value.trim();
    
    if (!file) {
      statusMsg.style.color = '#dc2626';
      statusMsg.textContent = '먼저 엑셀 파일을 선택해주세요.';
      return;
    }

    if (!password) {
      statusMsg.style.color = '#dc2626';
      statusMsg.textContent = '관리자 비밀번호를 입력해주세요.';
      return;
    }

    statusMsg.style.color = '#4f46e5';
    statusMsg.textContent = '엑셀 파싱 및 서버 전송을 준비 중입니다...';
    uploadBtn.disabled = true;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: 0 });
        
        statusMsg.textContent = '서버로 데이터를 업로드하고 있습니다...';

        const response = await fetch('/.netlify/functions/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            password: password,
            data: jsonData
          })
        });

        const resData = await response.json();

        if (response.ok) {
          statusMsg.style.color = '#16a34a';
          statusMsg.textContent = resData.message || '성공적으로 데이터를 업데이트했습니다!';
          pwdInput.value = '';
          fileInput.value = '';
        } else {
          statusMsg.style.color = '#dc2626';
          statusMsg.textContent = resData.detail || '업로드 중 오류가 발생했습니다.';
        }
      } catch (err) {
        console.error(err);
        statusMsg.style.color = '#dc2626';
        statusMsg.textContent = '파일 처리 또는 서버 통신 중 오류가 발생했습니다.';
      } finally {
        uploadBtn.disabled = false;
      }
    };
    
    reader.readAsArrayBuffer(file);
  });
});
