import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Dimensions,
  StatusBar,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import { AppCustomizationService } from '../services/AppCustomizationService';
import { Config } from '../config';

const {width, height} = Dimensions.get('window');

const currencies = [
  { code: 'USD', name: 'United States Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'SEK', name: 'Swedish Krona' },
  { code: 'NZD', name: 'New Zealand Dollar' },
  { code: 'MXN', name: 'Mexican Peso' },
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'HKD', name: 'Hong Kong Dollar' },
  { code: 'NOK', name: 'Norwegian Krone' },
  { code: 'TRY', name: 'Turkish Lira' },
  { code: 'RUB', name: 'Russian Ruble' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'BRL', name: 'Brazilian Real' },
  { code: 'ZAR', name: 'South African Rand' },
  { code: 'KRW', name: 'South Korean Won' }
];

const CurrencyPicker = React.memo(({value, onSelect, currencies}) => {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <View style={styles.currencyContainer}>
      <TouchableOpacity
        style={styles.currencyButton}
        onPress={() => setShowPicker(true)}>
        <Text style={styles.currencyText}>{value}</Text>
        <Icon name="arrow-drop-down" size={24} color="#666" />
      </TouchableOpacity>
      
      <Modal
        visible={showPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}>
        <View style={styles.modalBg}>
          <View style={styles.currencyModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Currency</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <Icon name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{marginBottom: 20}}>
              {currencies.map(currency => (
                <TouchableOpacity
                  key={currency.code}
                  style={styles.currencyOption}
                  onPress={() => {
                    onSelect(currency.code);
                    setShowPicker(false);
                  }}>
                  <View style={styles.currencyOptionContent}>
                    <Text style={styles.currencyOptionCode}>{currency.code}</Text>
                    <Text style={styles.currencyOptionName}>{currency.name}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const CurrencyConverterScreen = ({onSecretAccess}) => {
  const [amount, setAmount] = useState('1');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [exchangeRate, setExchangeRate] = useState(null);
  const [convertedAmount, setConvertedAmount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [secretTaps, setSecretTaps] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [showPinPad, setShowPinPad] = useState(false);
  const [pin, setPin] = useState('');
  const [errorAnimation, setErrorAnimation] = useState(false);


  useEffect(() => {
    fetchExchangeRate();
  }, [fromCurrency, toCurrency]);

  const fetchExchangeRate = async () => {
    if (fromCurrency === toCurrency) {
      setExchangeRate(1);
      return;
    }

    setLoading(true);
    try {
      const apiKey = Config.EXCHANGE_RATE_API_KEY;
      if (!apiKey || apiKey === 'YOUR_ACCESS_KEY_HERE') {
        console.warn('API Key not set. Using fallback rate of 1.12 for demo purposes.');
        // Fallback for demo so the app doesn't break entirely without an API key
        setExchangeRate(1.1234);
        return;
      }

      // Live endpoint structure for api.exchangerate.host
      const response = await axios.get(Config.EXCHANGE_RATE_API_URL, {
        params: {
          access_key: apiKey,
          source: fromCurrency,
          currencies: toCurrency,
          format: 1
        }
      });
      
      if (response.data && response.data.success) {
        // The API returns rates in the format quotes: {"USDGBP": 0.75}
        const quoteKey = `${fromCurrency}${toCurrency}`;
        const rate = response.data.quotes[quoteKey];
        if (rate) {
          setExchangeRate(rate);
        } else {
          throw new Error('Rate not found in response');
        }
      } else {
        throw new Error(response.data?.error?.info || 'API request failed');
      }
    } catch (error) {
      console.error('Failed to fetch real-time exchange rate:', error.message);
      Alert.alert('Network Error', 'Unable to fetch real-time exchange rates. Please check your internet connection or API key.');
      // Keep previous rate or fallback
      setExchangeRate(exchangeRate || 1.1234);
    } finally {
      setLoading(false);
    }
  };

  const convertCurrency = () => {
    if (exchangeRate && amount) {
      const result = parseFloat(amount) * exchangeRate;
      setConvertedAmount(result.toFixed(2));
    }
  };

  const swapCurrencies = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);
  };

  const handleSecretTap = () => {
    const currentTime = Date.now();
    
    // Reset if more than 2 seconds between taps
    if (currentTime - lastTapTime > 2000) {
      setSecretTaps(1);
    } else {
      setSecretTaps(prev => prev + 1);
    }
    
    setLastTapTime(currentTime);

    // Trigger secret access after 7 quick taps
    if (secretTaps >= 6) {
      setSecretTaps(0);
      setShowPinPad(true);
      setPin('');
    }
  };

  const handlePinInput = async (digit) => {
    if (pin.length < 6) {
      const newPin = pin + digit;
      setPin(newPin);
      
      if (newPin.length === 6) {
        // Validate PIN
        const correctPin = await AppCustomizationService.getDisguisePin();
        if (newPin === correctPin) {
          setShowPinPad(false);
          setPin('');
          onSecretAccess();
        } else {
          // Error state
          setErrorAnimation(true);
          setTimeout(() => {
            setPin('');
            setErrorAnimation(false);
          }, 500);
        }
      }
    }
  };

  const handleDeletePin = () => {
    setPin(prev => prev.slice(0, -1));
  };

const CurrencyPicker = React.memo(({value, onSelect, currencies}) => {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <View style={styles.currencyContainer}>
      <TouchableOpacity
        style={styles.currencyButton}
        onPress={() => setShowPicker(true)}>
        <Text style={styles.currencyText}>{value}</Text>
        <Icon name="arrow-drop-down" size={24} color="#666" />
      </TouchableOpacity>
      
      <Modal
        visible={showPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}>
        <View style={styles.modalBg}>
          <View style={styles.currencyModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Currency</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <Icon name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{marginBottom: 20}}>
              {currencies.map(currency => (
                <TouchableOpacity
                  key={currency.code}
                  style={styles.currencyOption}
                  onPress={() => {
                    onSelect(currency.code);
                    setShowPicker(false);
                  }}>
                  <View style={styles.currencyOptionContent}>
                    <Text style={styles.currencyOptionCode}>{currency.code}</Text>
                    <Text style={styles.currencyOptionName}>{currency.name}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
});

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#121212" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity activeOpacity={1} onPress={handleSecretTap}>
          <Text style={styles.headerTitle}>Currency Exchange Rate</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Amount Input */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Amount</Text>
          <TextInput
            style={styles.amountInput}
            value={amount}
            onChangeText={setAmount}
            placeholder="Enter amount"
            keyboardType="numeric"
            selectTextOnFocus
          />
        </View>

        {/* From Currency */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>From</Text>
          <CurrencyPicker
            value={fromCurrency}
            onSelect={setFromCurrency}
            currencies={currencies}
          />
        </View>

        {/* Swap Button */}
        <View style={styles.swapContainer}>
          <TouchableOpacity style={styles.swapButton} onPress={swapCurrencies}>
            <Icon name="swap-vert" size={28} color="#007AFF" />
          </TouchableOpacity>
        </View>

        {/* To Currency */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>To</Text>
          <CurrencyPicker
            value={toCurrency}
            onSelect={setToCurrency}
            currencies={currencies}
          />
        </View>

        {/* Exchange Rate */}
        {exchangeRate && (
          <View style={styles.rateContainer}>
            <Text style={styles.rateText}>
              1 {fromCurrency} = {exchangeRate.toFixed(4)} {toCurrency}
            </Text>
          </View>
        )}

        {/* Convert Button */}
        <TouchableOpacity
          style={[styles.convertButton, loading && styles.convertButtonDisabled]}
          onPress={convertCurrency}
          disabled={loading}>
          <Text style={styles.convertButtonText}>
            {loading ? 'Loading...' : 'Convert'}
          </Text>
        </TouchableOpacity>

        {/* Result */}
        {convertedAmount && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultAmount}>{amount} {fromCurrency}</Text>
            <Text style={styles.resultEquals}>=</Text>
            <Text style={styles.resultConverted}>{convertedAmount} {toCurrency}</Text>
          </View>
        )}

        {/* Popular Conversions Note */}
        <View style={styles.popularSection}>
          <Text style={styles.popularTitle}>Real-time Global Rates Active</Text>
          <Text style={styles.popularSubtitle}>Rates are fetched automatically upon selection.</Text>
        </View>
      </ScrollView>

      {/* PIN Pad Modal */}
      <Modal visible={showPinPad} transparent animationType="fade">
        <View style={styles.pinModalContainer}>
          <View style={styles.pinModalContent}>
            <Text style={styles.pinTitle}>Enter PIN</Text>
            
            <View style={[styles.pinDotsContainer, errorAnimation && styles.pinError]}>
              {[0, 1, 2, 3, 4, 5].map(index => (
                <View 
                  key={index} 
                  style={[styles.pinDot, pin.length > index && styles.pinDotFilled]} 
                />
              ))}
            </View>

            <View style={styles.keypadContainer}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                <TouchableOpacity 
                  key={num} 
                  style={styles.keypadButton}
                  onPress={() => handlePinInput(num.toString())}>
                  <Text style={styles.keypadText}>{num}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity 
                style={styles.keypadButton}
                onPress={() => {
                  setShowPinPad(false);
                  setPin('');
                }}>
                <Icon name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.keypadButton}
                onPress={() => handlePinInput('0')}>
                <Text style={styles.keypadText}>0</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.keypadButton}
                onPress={handleDeletePin}>
                <Icon name="backspace" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212', // Premium Dark Mode
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#1e1e1e',
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#a0a0a0',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  amountInput: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 24,
    fontWeight: '600',
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#333333',
  },
  currencyContainer: {
    position: 'relative',
  },
  currencyButton: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333333',
  },
  currencyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  currencyOption: {
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#2c2c2c',
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencyOptionContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  currencyOptionCode: {
    fontSize: 18,
    color: '#ffffff',
    fontWeight: '600',
  },
  currencyOptionName: {
    fontSize: 15,
    color: '#9ca3af',
    fontWeight: '400',
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  currencyModalContent: {
    backgroundColor: '#1e1e1e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: height * 0.75,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  swapContainer: {
    alignItems: 'center',
    marginVertical: -16,
    zIndex: 10,
  },
  swapButton: {
    backgroundColor: '#3b82f6', // Bright distinct blue for premium feel
    borderRadius: 30,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    borderWidth: 4,
    borderColor: '#121212',
  },
  rateContainer: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 24,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  rateText: {
    fontSize: 15,
    color: '#60a5fa',
    textAlign: 'center',
    fontWeight: '500',
  },
  convertButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 16,
    paddingVertical: 18,
    marginTop: 24,
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  convertButtonDisabled: {
    backgroundColor: '#333333',
    shadowOpacity: 0,
    elevation: 0,
  },
  convertButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  resultContainer: {
    backgroundColor: '#1e1e1e',
    borderRadius: 20,
    padding: 24,
    marginTop: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333333',
    elevation: 2,
  },
  resultAmount: {
    fontSize: 18,
    color: '#9ca3af',
    fontWeight: '500',
  },
  resultEquals: {
    fontSize: 24,
    color: '#6b7280',
    marginVertical: 4,
  },
  resultConverted: {
    fontSize: 36,
    fontWeight: '800',
    color: '#ffffff',
  },
  popularSection: {
    marginTop: 40,
    marginBottom: 40,
  },
  popularTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  popularSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
  },
  pinModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinModalContent: {
    width: '85%',
    backgroundColor: '#1e1e1e',
    borderRadius: 24,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333333',
  },
  pinTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 24,
  },
  pinDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 40,
  },
  pinError: {
    // Add subtle shake animation in real app, basic red highlight for now
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#6b7280',
    marginHorizontal: 8,
  },
  pinDotFilled: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  keypadContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: 280,
  },
  keypadButton: {
    width: 70,
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 10,
    borderRadius: 35,
    backgroundColor: '#2c2c2c',
  },
  keypadText: {
    fontSize: 28,
    color: '#ffffff',
    fontWeight: '400',
  },
});

export default CurrencyConverterScreen;
