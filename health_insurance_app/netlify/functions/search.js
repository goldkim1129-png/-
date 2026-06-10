const admin = require('./firebaseAdmin');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { emp_id, name } = event.queryStringParameters;

    if (!emp_id || !name) {
      return {
        statusCode: 400,
        body: JSON.stringify({ status: 'error', message: '직번과 성명을 모두 입력해야 합니다.' })
      };
    }

    const db = admin.firestore();
    // Query based on normalized fields created during upload
    const snapshot = await db.collection('insuranceData')
      .where('_normalizedId', '==', String(emp_id).trim())
      .where('_normalizedName', '==', String(name).trim())
      .limit(1)
      .get();

    if (snapshot.empty) {
      return {
        statusCode: 404,
        body: JSON.stringify({ status: 'error', message: '해당 직번과 성명으로 일치하는 데이터가 없습니다.' })
      };
    }

    const doc = snapshot.docs[0];
    const data = doc.data();

    // Clean up internal keys before returning
    delete data._normalizedId;
    delete data._normalizedName;

    return {
      statusCode: 200,
      body: JSON.stringify({ status: 'success', data: data })
    };

  } catch (err) {
    console.error('Search Error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ status: 'error', message: '서버 내부 오류가 발생했습니다.' })
    };
  }
};
