/**
 * Mock Payment Service for Testing
 * USE THIS TEMPORARILY while waiting for MeSomb sandbox activation
 * 
 * TO ENABLE: Set USE_MOCK_PAYMENT=true in .env
 * TO DISABLE: Set USE_MOCK_PAYMENT=false in .env
 */

class MockPaymentService {
  constructor() {
    console.log('⚠️  MOCK PAYMENT SERVICE ACTIVE - NOT USING REAL PAYMENTS');
    console.log('⚠️  Remember to switch back to MeSomb once activated!');
  }

  /**
   * Simulate payment processing
   * @param {Object} paymentData - Payment information
   * @returns {Promise<Object>} Simulated payment result
   */
  async processSubscriptionPayment(paymentData) {
    const { amount, phoneNumber, plan, userId, userName } = paymentData;

    console.log('\n🧪 ===== MOCK PAYMENT =====');
    console.log('Plan:', plan);
    console.log('Amount:', amount, 'FCFA');
    console.log('Phone:', phoneNumber);
    console.log('User:', userName);
    console.log('========================\n');

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Detect service from phone number
    const service = this.detectService(phoneNumber);

    // Generate mock transaction ID
    const transactionId = `MOCK_SUB_${userId}_${Date.now()}`;
    const mesombTransactionId = `MOCK_TX_${Date.now()}`;

    console.log('✅ MOCK: Payment initiated successfully');
    console.log('Transaction ID:', transactionId);
    console.log('Service:', service);

    return {
      success: true,
      transactionId: transactionId,
      mesombTransactionId: mesombTransactionId,
      status: 'PENDING',
      message: '🧪 MOCK PAYMENT: Please approve on your phone (simulated)',
      service: service,
      phoneNumber: phoneNumber,
      amount: amount,
      _isMock: true
    };
  }

  /**
   * Simulate payment verification
   * @param {string} transactionId - Transaction reference
   * @returns {Promise<Object>} Simulated verification result
   */
  async verifyPayment(transactionId) {
    console.log('\n🧪 ===== MOCK VERIFICATION =====');
    console.log('Verifying transaction:', transactionId);

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));

    console.log('✅ MOCK: Payment verified successfully');
    console.log('================================\n');

    return {
      success: true,
      status: 'SUCCESS',
      amount: 19.99,
      transactionId: transactionId,
      mesombTransactionId: `MOCK_MESOMB_${Date.now()}`,
      service: 'MTN',
      isPaid: true,
      message: '🧪 MOCK PAYMENT: Payment completed (simulated)',
      _isMock: true
    };
  }

  /**
   * Detect service from phone number (same logic as real service)
   * @param {string} phoneNumber - Phone number
   * @returns {string} Service type
   */
  detectService(phoneNumber) {
    const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    if (cleaned.match(/^(\+237|237)?6(7|50|51|52|53|54|8)/)) {
      return 'MTN';
    } else if (cleaned.match(/^(\+237|237)?6(9|55|56|57|58|59)/)) {
      return 'ORANGE';
    }
    
    return 'MTN';
  }

  /**
   * Simulate getting transaction status
   * @param {string} transactionId - Transaction ID
   * @returns {Promise<Object>} Status result
   */
  async getStatus(transactionId) {
    console.log('🧪 MOCK: Checking status for', transactionId);
    
    return {
      success: true,
      status: 'SUCCESS',
      isPaid: true,
      message: 'Mock payment successful'
    };
  }

  /**
   * Simulate beat purchase payment
   * @param {Object} paymentData - Payment information
   * @returns {Promise<Object>} Simulated payment result
   */
  async processBeatPurchasePayment(paymentData) {
    const { amount, phoneNumber, beatId, beatTitle, buyerId, buyerName, producerId, producerName } = paymentData;

    console.log('\n🧪 ===== MOCK BEAT PURCHASE PAYMENT =====');
    console.log('Beat:', beatTitle);
    console.log('Amount:', amount, 'FCFA');
    console.log('Buyer:', buyerName);
    console.log('Producer:', producerName);
    console.log('Phone:', phoneNumber);
    console.log('====================================\n');

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Detect service from phone number
    const service = this.detectService(phoneNumber);

    // Generate mock transaction ID
    const transactionId = `MOCK_BEAT_${beatId}_${buyerId}_${Date.now()}`;
    const mesombTransactionId = `MOCK_TX_${Date.now()}`;

    console.log('✅ MOCK: Beat purchase payment initiated successfully');
    console.log('Transaction ID:', transactionId);
    console.log('Service:', service);

    return {
      success: true,
      transactionId: transactionId,
      mesombTransactionId: mesombTransactionId,
      status: 'PENDING',
      message: '🧪 MOCK PAYMENT: Please approve on your phone (simulated)',
      service: service,
      phoneNumber: phoneNumber,
      amount: amount,
      beatId: beatId,
      beatTitle: beatTitle,
      _isMock: true
    };
  }
}

module.exports = new MockPaymentService();
