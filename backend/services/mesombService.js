const { PaymentOperation, TransactionOperation } = require('@hachther/mesomb');

/**
 * MeSomb Payment Service for Beastrumental
 * Handles subscription payments via MTN Mobile Money and Orange Money
 */

class MeSombService {
  constructor() {
    this.applicationKey = process.env.MESOMB_APPLICATION_KEY;
    this.accessKey = process.env.MESOMB_ACCESS_KEY;
    this.secretKey = process.env.MESOMB_SECRET_KEY;
    
    // Validate configuration
    if (!this.applicationKey || !this.accessKey || !this.secretKey) {
      console.error('MeSomb credentials not configured properly');
      throw new Error('MeSomb payment gateway not configured');
    }
  }

  /**
   * Initialize payment operation
   * @returns {PaymentOperation} MeSomb payment operation instance
   */
  getPaymentOperation() {
    return new PaymentOperation({
      applicationKey: this.applicationKey,
      accessKey: this.accessKey,
      secretKey: this.secretKey
    });
  }

  /**
   * Initialize transaction operation for status checks
   * @returns {TransactionOperation} MeSomb transaction operation instance
   */
  getTransactionOperation() {
    return new TransactionOperation({
      applicationKey: this.applicationKey,
      accessKey: this.accessKey,
      secretKey: this.secretKey
    });
  }

  /**
   * Detect service type from phone number
   * @param {string} phoneNumber - Phone number to check
   * @returns {string} Service type ('MTN' or 'ORANGE')
   */
  detectService(phoneNumber) {
    // Remove spaces and special characters
    const cleaned = phoneNumber.replace(/[\s\-\(\)]/g, '');
    
    // MTN Cameroon prefixes: 67, 650-654, 68
    // Orange Cameroon prefixes: 69, 655-659
    
    if (cleaned.match(/^(\+237|237)?6(7|50|51|52|53|54|8)/)) {
      return 'MTN';
    } else if (cleaned.match(/^(\+237|237)?6(9|55|56|57|58|59)/)) {
      return 'ORANGE';
    }
    
    // Default to MTN if can't detect
    return 'MTN';
  }

  /**
   * Format phone number for MeSomb (Cameroon format)
   * @param {string} phoneNumber - Raw phone number
   * @returns {string} Formatted phone number (237XXXXXXXXX)
   */
  formatPhoneNumber(phoneNumber) {
    // Remove all non-digit characters
    let cleaned = phoneNumber.replace(/\D/g, '');
    
    // Remove leading zeros
    cleaned = cleaned.replace(/^0+/, '');
    
    // Add country code if not present
    if (!cleaned.startsWith('237')) {
      cleaned = '237' + cleaned;
    }
    
    return cleaned;
  }

  /**
   * Process subscription payment
   * @param {Object} paymentData - Payment information
   * @param {number} paymentData.amount - Amount in XAF (CFA Francs)
   * @param {string} paymentData.phoneNumber - Customer phone number
   * @param {string} paymentData.plan - Subscription plan name
   * @param {string} paymentData.userId - User ID
   * @param {string} paymentData.userName - User name
   * @returns {Promise<Object>} Payment result
   */
  async processSubscriptionPayment(paymentData) {
    try {
      const { amount, phoneNumber, plan, userId, userName } = paymentData;

      // Format phone number
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Detect service (MTN or Orange)
      const service = this.detectService(formattedPhone);
      
      // Create unique reference
      const reference = `SUB_${userId}_${Date.now()}`;
      
      console.log('=== MeSomb Payment Debug Info ===');
      console.log('Application Key:', this.applicationKey ? `${this.applicationKey.substring(0, 10)}...` : 'MISSING');
      console.log('Access Key:', this.accessKey ? `${this.accessKey.substring(0, 10)}...` : 'MISSING');
      console.log('Secret Key:', this.secretKey ? `${this.secretKey.substring(0, 10)}...` : 'MISSING');
      console.log('Service:', service);
      console.log('Phone:', formattedPhone);
      console.log('Amount:', amount);
      console.log('Reference:', reference);
      console.log('================================');
      
      // Initialize payment operation
      const payment = this.getPaymentOperation();
      
      console.log(`Initiating ${service} payment for ${formattedPhone}: ${amount} XAF`);
      
      // Prepare payment request
      const paymentRequest = {
        amount: parseFloat(amount),
        service: service,
        payer: formattedPhone,
        nonce: reference,
        trxID: reference
      };

      console.log('Payment Request:', JSON.stringify(paymentRequest, null, 2));
      
      // Make payment collection request
      const response = await payment.makeCollect(paymentRequest);

      console.log('MeSomb Payment Response:', JSON.stringify(response, null, 2));

      // Check if payment was successful
      if (response.success) {
        return {
          success: true,
          transactionId: reference,
          mesombTransactionId: response.transaction?.pk || response.reference,
          status: response.transaction?.status || 'PENDING',
          message: 'Payment initiated successfully. Please approve on your phone.',
          service: service,
          phoneNumber: formattedPhone,
          amount: amount
        };
      } else {
        return {
          success: false,
          message: response.message || 'Payment initiation failed',
          error: response.error
        };
      }
    } catch (error) {
      console.error('=== MeSomb Payment Error ===');
      console.error('Error Type:', error.constructor.name);
      console.error('Error Message:', error.message);
      console.error('Error Code:', error.code);
      console.error('Full Error:', error);
      console.error('===========================');
      
      // Handle specific MeSomb errors
      let errorMessage = 'Payment processing failed';
      
      // Check for specific error patterns
      if (error.message && error.message.includes('500')) {
        errorMessage = 'MeSomb server error. Please verify your API credentials are activated for sandbox/production use.';
      } else if (error.message && error.message.includes('unauthorized')) {
        errorMessage = 'Invalid API credentials. Please check your MeSomb keys.';
      } else if (error.message && error.message.includes('insufficient')) {
        errorMessage = 'Insufficient balance. Please recharge your mobile money account.';
      } else if (error.message && error.message.includes('timeout')) {
        errorMessage = 'Payment request timed out. Please try again.';
      } else if (error.message && error.message.includes('invalid')) {
        errorMessage = 'Invalid phone number or service. Please check your number.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        message: errorMessage,
        error: error.message || error.toString(),
        debug: {
          errorType: error.constructor.name,
          errorCode: error.code,
          suggestion: 'Please verify: 1) API keys are correct, 2) Sandbox access is enabled, 3) Phone number format is valid'
        }
      };
    }
  }

  /**
   * Verify payment status
   * @param {string} transactionId - Transaction reference ID
   * @returns {Promise<Object>} Payment status
   */
  async verifyPayment(transactionId) {
    try {
      const transaction = this.getTransactionOperation();
      
      console.log(`Verifying payment status for: ${transactionId}`);
      
      // Get transaction status
      const response = await transaction.getStatus([transactionId]);
      
      console.log('MeSomb Verification Response:', response);

      if (response && response.length > 0) {
        const txn = response[0];
        
        return {
          success: txn.status === 'SUCCESS' || txn.status === 'COMPLETED',
          status: txn.status,
          amount: txn.amount,
          transactionId: transactionId,
          mesombTransactionId: txn.pk,
          service: txn.service,
          isPaid: txn.status === 'SUCCESS' || txn.status === 'COMPLETED',
          message: this.getStatusMessage(txn.status)
        };
      } else {
        return {
          success: false,
          status: 'NOT_FOUND',
          message: 'Transaction not found',
          isPaid: false
        };
      }
    } catch (error) {
      console.error('MeSomb Verification Error:', error);
      
      return {
        success: false,
        status: 'ERROR',
        message: error.message || 'Payment verification failed',
        error: error.message || error.toString(),
        isPaid: false
      };
    }
  }

  /**
   * Get human-readable status message
   * @param {string} status - MeSomb transaction status
   * @returns {string} Status message
   */
  getStatusMessage(status) {
    const statusMessages = {
      'PENDING': 'Payment is pending. Please approve on your phone.',
      'SUCCESS': 'Payment completed successfully',
      'COMPLETED': 'Payment completed successfully',
      'FAILED': 'Payment failed. Please try again.',
      'CANCELLED': 'Payment was cancelled',
      'EXPIRED': 'Payment request expired. Please try again.'
    };
    
    return statusMessages[status] || `Payment status: ${status}`;
  }

  /**
   * Get transactions by date range
   * @param {Date} startDate - Start date
   * @param {Date} endDate - End date
   * @returns {Promise<Object>} Transactions list
   */
  async getTransactionsByDateRange(startDate, endDate) {
    try {
      const transaction = this.getTransactionOperation();
      
      const response = await transaction.getTransactions({
        start: startDate,
        end: endDate
      });
      
      return {
        success: true,
        transactions: response
      };
    } catch (error) {
      console.error('MeSomb Get Transactions Error:', error);
      
      return {
        success: false,
        message: error.message || 'Failed to fetch transactions',
        error: error.message || error.toString()
      };
    }
  }

  /**
   * Process beat purchase payment
   * @param {Object} paymentData - Payment information
   * @param {number} paymentData.amount - Amount in XAF (CFA Francs)
   * @param {string} paymentData.phoneNumber - Customer phone number
   * @param {string} paymentData.beatId - Beat ID
   * @param {string} paymentData.beatTitle - Beat title
   * @param {string} paymentData.buyerId - Buyer ID
   * @param {string} paymentData.buyerName - Buyer name
   * @param {string} paymentData.producerId - Producer ID
   * @param {string} paymentData.producerName - Producer name
   * @returns {Promise<Object>} Payment result
   */
  async processBeatPurchasePayment(paymentData) {
    try {
      const { amount, phoneNumber, beatId, beatTitle, buyerId, buyerName, producerId, producerName } = paymentData;

      // Format phone number
      const formattedPhone = this.formatPhoneNumber(phoneNumber);
      
      // Detect service (MTN or Orange)
      const service = this.detectService(formattedPhone);
      
      // Create unique reference
      const reference = `BEAT_${beatId}_${buyerId}_${Date.now()}`;
      
      console.log('=== MeSomb Beat Purchase Debug Info ===');
      console.log('Service:', service);
      console.log('Phone:', formattedPhone);
      console.log('Amount:', amount, 'FCFA');
      console.log('Beat:', beatTitle);
      console.log('Buyer:', buyerName);
      console.log('Producer:', producerName);
      console.log('Reference:', reference);
      console.log('=======================================');
      
      // Initialize payment operation
      const payment = this.getPaymentOperation();
      
      console.log(`Initiating ${service} payment for beat purchase: ${formattedPhone}: ${amount} FCFA`);
      
      // Prepare payment request
      const paymentRequest = {
        amount: parseFloat(amount),
        service: service,
        payer: formattedPhone,
        nonce: reference,
        trxID: reference
      };

      console.log('Payment Request:', JSON.stringify(paymentRequest, null, 2));
      
      // Make payment collection request
      const response = await payment.makeCollect(paymentRequest);

      console.log('MeSomb Beat Purchase Response:', JSON.stringify(response, null, 2));

      // Check if payment was successful
      if (response.success) {
        return {
          success: true,
          transactionId: reference,
          mesombTransactionId: response.transaction?.pk || response.reference,
          status: response.transaction?.status || 'PENDING',
          message: 'Payment initiated successfully. Please approve on your phone to purchase this beat.',
          service: service,
          phoneNumber: formattedPhone,
          amount: amount,
          beatId: beatId,
          beatTitle: beatTitle
        };
      } else {
        return {
          success: false,
          message: response.message || 'Payment initiation failed',
          error: response.error
        };
      }
    } catch (error) {
      console.error('=== MeSomb Beat Purchase Error ===');
      console.error('Error Type:', error.constructor.name);
      console.error('Error Message:', error.message);
      console.error('Full Error:', error);
      console.error('==================================');
      
      // Handle specific MeSomb errors
      let errorMessage = 'Beat purchase payment failed';
      
      if (error.message && error.message.includes('500')) {
        errorMessage = 'MeSomb server error. Please verify your API credentials are activated.';
      } else if (error.message && error.message.includes('insufficient')) {
        errorMessage = 'Insufficient balance. Please recharge your mobile money account.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        message: errorMessage,
        error: error.message || error.toString()
      };
    }
  }
}

// Export singleton instance
module.exports = new MeSombService();
