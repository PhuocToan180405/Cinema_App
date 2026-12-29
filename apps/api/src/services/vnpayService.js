import { createHmac } from 'node:crypto';

export const VNPAY_SANDBOX_URL = 'https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html';

// Định dạng ngày theo chuẩn yyyyMMddHHmmss giờ Việt Nam (UTC+7) mà VNPAY yêu cầu
function formatVnpayDate(dateInput) {
  const vnTime = new Date(new Date(dateInput).getTime() + 7 * 60 * 60 * 1000);
  return vnTime.toISOString().replace(/[-:T]/g, '').slice(0, 14);
}

// Sắp xếp tham số theo alphabet và mã hóa query string đúng chuẩn VNPAY
function buildSortedQueryString(params) {
  return Object.keys(params)
    .sort()
    .map((key) => {
      const encodedKey = encodeURIComponent(key);
      const encodedValue = encodeURIComponent(String(params[key])).replace(/%20/g, '+');
      return `${encodedKey}=${encodedValue}`;
    })
    .join('&');
}

// Ký HMAC-SHA512 bằng secret key của VNPAY
function signHmacSha512(secretKey, dataText) {
  return createHmac('sha512', secretKey).update(dataText, 'utf8').digest('hex');
}

export function createVnpayService(config) {
  const isVnpayReady =
    config.PAYMENT_PROVIDER === 'vnpay' &&
    Boolean(config.VNPAY_TMN_CODE && config.VNPAY_HASH_SECRET);

  // Tạo link chuyển hướng sang cổng thanh toán VNPAY Sandbox
  function createPaymentUrl({
    orderCode,
    amount,
    orderInfo,
    ipAddress,
    createdAt,
    expiresAt,
    returnBaseUrl,
  }) {
    const cleanIp = (ipAddress || '127.0.0.1').replace(/^::ffff:/, '');
    const apiBaseUrl = (returnBaseUrl || config.PUBLIC_API_URL).replace(/\/$/, '');
    const params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: config.VNPAY_TMN_CODE,
      vnp_Amount: String(amount * 100), // VNPAY tính theo đơn vị đồng x 100
      vnp_CurrCode: 'VND',
      vnp_TxnRef: String(orderCode),
      vnp_OrderInfo: orderInfo,
      vnp_OrderType: 'other',
      vnp_Locale: 'vn',
      vnp_IpAddr: cleanIp === '::1' ? '127.0.0.1' : cleanIp,
      vnp_ReturnUrl: `${apiBaseUrl}/api/v1/payments/vnpay/return`,
      vnp_CreateDate: formatVnpayDate(createdAt),
      vnp_ExpireDate: formatVnpayDate(expiresAt),
    };

    const queryString = buildSortedQueryString(params);
    const secureHash = signHmacSha512(config.VNPAY_HASH_SECRET, queryString);

    return `${VNPAY_SANDBOX_URL}?${queryString}&vnp_SecureHash=${secureHash}`;
  }

  // Kiểm tra chữ ký VNPAY trả về (dùng cho cả Return URL và IPN)
  function verifyCallback(queryParams) {
    if (!isVnpayReady || !queryParams || typeof queryParams !== 'object') {
      return { valid: false };
    }

    const receivedHash = String(queryParams.vnp_SecureHash || '').toLowerCase();
    const dataToVerify = {};

    for (const [key, value] of Object.entries(queryParams)) {
      if (key.startsWith('vnp_') && key !== 'vnp_SecureHash' && key !== 'vnp_SecureHashType') {
        dataToVerify[key] = value;
      }
    }

    const expectedHash = signHmacSha512(
      config.VNPAY_HASH_SECRET,
      buildSortedQueryString(dataToVerify),
    ).toLowerCase();

    if (!receivedHash || receivedHash !== expectedHash) {
      return { valid: false };
    }

    const isSuccess =
      queryParams.vnp_ResponseCode === '00' &&
      (!queryParams.vnp_TransactionStatus || queryParams.vnp_TransactionStatus === '00');

    return {
      valid: true,
      isSuccess,
      orderCode: Number(queryParams.vnp_TxnRef),
      amount: Number(queryParams.vnp_Amount) / 100,
      transactionNo: String(queryParams.vnp_TransactionNo || ''),
      responseCode: String(queryParams.vnp_ResponseCode || ''),
    };
  }

  return {
    isVnpayReady,
    publicApiUrl: config.PUBLIC_API_URL,
    createPaymentUrl,
    verifyCallback,
  };
}
