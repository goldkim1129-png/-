document.addEventListener('DOMContentLoaded', () => {
  const searchBtn = document.getElementById('searchBtn');
  const empIdInput = document.getElementById('empId');
  const empNameInput = document.getElementById('empName');
  const errorMsg = document.getElementById('errorMsg');
  const resultCard = document.getElementById('resultCard');

  const formatCurrency = (value) => {
    if (!value || isNaN(value)) return '0원';
    return Number(value).toLocaleString('ko-KR') + '원';
  };

  searchBtn.addEventListener('click', async () => {
    const empId = empIdInput.value.trim();
    const empName = empNameInput.value.trim();
    
    // Reset state
    errorMsg.style.display = 'none';
    resultCard.classList.remove('active');
    
    if (!empId || !empName) {
      errorMsg.textContent = '직번과 성명을 모두 입력해주세요.';
      errorMsg.style.display = 'block';
      return;
    }

    try {
      searchBtn.textContent = '조회 중...';
      searchBtn.disabled = true;

      // API Call to backend (Netlify Functions)
      const response = await fetch(`/.netlify/functions/search?emp_id=${encodeURIComponent(empId)}&name=${encodeURIComponent(empName)}`);
      const resData = await response.json();

      if (response.ok && resData.status === 'success') {
        const record = resData.data;

        // Find keys dynamically as before or use exact keys if known
        const nameKey = Object.keys(record).find(k => k.includes('성명') || k.includes('이름'));
        const deptKey = Object.keys(record).find(k => k.includes('소속') || k.includes('부서'));
        const refundKey = Object.keys(record).find(k => k.includes('환급'));
        const collectKey = Object.keys(record).find(k => k.includes('징수'));

        document.getElementById('resName').textContent = nameKey ? record[nameKey] : empName;
        document.getElementById('resDept').textContent = deptKey ? record[deptKey] : '소속 없음';
        
        const refundAmt = refundKey ? record[refundKey] : 0;
        const collectAmt = collectKey ? record[collectKey] : 0;
        
        document.getElementById('resRefund').textContent = formatCurrency(refundAmt);
        document.getElementById('resCollect').textContent = formatCurrency(collectAmt);

        // Render monthly deductions
        const monthlyContainer = document.getElementById('monthlyDeductions');
        monthlyContainer.innerHTML = '';
        
        for (let i = 1; i <= 12; i++) {
          const monthKey = Object.keys(record).find(k => k.replace(/\s+/g, '').includes(`${i}월`));
          const monthAmt = monthKey ? record[monthKey] : 0;
          
          const div = document.createElement('div');
          div.className = 'month-item';
          
          const mLabel = document.createElement('span');
          mLabel.style.color = 'var(--text-light)';
          mLabel.textContent = `${i}월`;
          
          const mVal = document.createElement('span');
          mVal.style.fontWeight = '600';
          mVal.textContent = formatCurrency(monthAmt);
          
          div.appendChild(mLabel);
          div.appendChild(mVal);
          monthlyContainer.appendChild(div);
        }

        resultCard.classList.add('active');
      } else {
        errorMsg.textContent = resData.message || '해당 직번과 성명으로 조회된 내역이 없습니다.';
        errorMsg.style.display = 'block';
      }
    } catch (e) {
      console.error(e);
      errorMsg.textContent = '서버 통신 중 오류가 발생했습니다.';
      errorMsg.style.display = 'block';
    } finally {
      searchBtn.textContent = '조회하기';
      searchBtn.disabled = false;
    }
  });

  // Support Enter key
  empNameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      searchBtn.click();
    }
  });
  empIdInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      empNameInput.focus();
    }
  });
});
