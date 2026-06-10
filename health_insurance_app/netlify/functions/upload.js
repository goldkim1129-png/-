const admin = require('./firebaseAdmin');

exports.handler = async (event, context) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const body = JSON.parse(event.body);
    const { password, data } = body;

    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '12345';

    if (password !== ADMIN_PASSWORD) {
      return {
        statusCode: 401,
        body: JSON.stringify({ detail: '관리자 비밀번호가 일치하지 않습니다.' })
      };
    }

    if (!data || !Array.isArray(data)) {
      return {
        statusCode: 400,
        body: JSON.stringify({ detail: '유효한 엑셀 데이터가 전송되지 않았습니다.' })
      };
    }

    const db = admin.firestore();
    const collectionRef = db.collection('insuranceData');

    // To replace existing data, we first delete all documents in the collection
    // Note: In a production scenario with millions of docs, batch delete is needed.
    // Assuming < 500 records for a typical small company batch.
    const snapshot = await collectionRef.get();
    const batchDelete = db.batch();
    snapshot.docs.forEach((doc) => {
      batchDelete.delete(doc.ref);
    });
    await batchDelete.commit();

    // Now insert new data in batches (Firestore batch limit is 500)
    // We'll just do a simple loop and batch them if necessary
    let batchInsert = db.batch();
    let count = 0;
    
    for (const record of data) {
      // Ensure specific keys are strings for easier querying
      const keys = Object.keys(record);
      const idKey = keys.find(k => k.includes('직번') || k.includes('사번') || k.includes('ID'));
      const nameKey = keys.find(k => k.includes('성명') || k.includes('이름'));
      
      let docData = { ...record };
      // Save normalized fields for easy querying
      if (idKey && record[idKey]) docData._normalizedId = String(record[idKey]).trim();
      if (nameKey && record[nameKey]) docData._normalizedName = String(record[nameKey]).trim();

      const docRef = collectionRef.doc();
      batchInsert.set(docRef, docData);
      count++;

      if (count % 490 === 0) {
        await batchInsert.commit();
        batchInsert = db.batch();
      }
    }
    
    // Commit remaining
    if (count % 490 !== 0) {
      await batchInsert.commit();
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ message: `총 ${data.length}건이 성공적으로 업데이트 되었습니다.` })
    };

  } catch (err) {
    console.error('Upload Error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ detail: '서버 내부 오류가 발생했습니다.' })
    };
  }
};
