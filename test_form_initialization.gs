/**
 * @file test_form_initialization.gs
 * @description Comprehensive test for form initialization and configuration functionality
 */

function testFormInitialization() {
  console.log('=== Testing Form Initialization ===');
  
  const results = {
    serviceRegistration: false,
    serviceInitialization: false,
    formConfigurationValid: false,
    formConfigurationUndefined: false,
    availableForms: [],
    errors: []
  };
  
  try {
    // Test 1: Check if FormInitializationService is registered
    console.log('1. Testing service registration...');
    if (typeof FormInitializationService !== 'undefined') {
      results.serviceRegistration = true;
      console.log('✓ FormInitializationService is defined');
    } else {
      results.errors.push('FormInitializationService is not defined');
      console.log('✗ FormInitializationService is not defined');
    }
    
    // Test 2: Check if service has required methods
    console.log('2. Testing service methods...');
    if (FormInitializationService && typeof FormInitializationService.getFormConfiguration === 'function') {
      results.serviceInitialization = true;
      console.log('✓ getFormConfiguration method exists');
    } else {
      results.errors.push('getFormConfiguration method missing');
      console.log('✗ getFormConfiguration method missing');
    }
    
    // Test 3: Test valid form configuration
    console.log('3. Testing valid form configuration...');
    if (FormInitializationService) {
      const validConfig = FormInitializationService.getFormConfiguration('aluno');
      if (validConfig && validConfig.success) {
        results.formConfigurationValid = true;
        console.log('✓ Valid form configuration retrieved successfully');
      } else {
        results.errors.push('Failed to get valid form configuration: ' + (validConfig ? validConfig.message : 'null response'));
        console.log('✗ Failed to get valid form configuration');
      }
    }
    
    // Test 4: Test undefined form name handling
    console.log('4. Testing undefined form name handling...');
    if (FormInitializationService) {
      const undefinedConfig = FormInitializationService.getFormConfiguration(undefined);
      if (undefinedConfig && !undefinedConfig.success && undefinedConfig.message.includes('undefined')) {
        results.formConfigurationUndefined = true;
        console.log('✓ Undefined form name properly handled');
      } else {
        results.errors.push('Undefined form name not properly handled');
        console.log('✗ Undefined form name not properly handled');
      }
    }
    
    // Test 5: List available forms
    console.log('5. Listing available forms...');
    if (FormInitializationService && FormInitializationService.FORM_CONFIGS) {
      results.availableForms = Object.keys(FormInitializationService.FORM_CONFIGS || {});
      console.log('✓ Available forms:', results.availableForms);
    } else {
      console.log('✗ Could not access FORM_CONFIGS');
    }
    
  } catch (error) {
    results.errors.push('Test execution error: ' + error.message);
    console.log('✗ Test execution error:', error.message);
  }
  
  // Summary
  console.log('\n=== Test Results Summary ===');
  console.log('Service Registration:', results.serviceRegistration ? '✓' : '✗');
  console.log('Service Initialization:', results.serviceInitialization ? '✓' : '✗');
  console.log('Valid Form Config:', results.formConfigurationValid ? '✓' : '✗');
  console.log('Undefined Handling:', results.formConfigurationUndefined ? '✓' : '✗');
  console.log('Available Forms:', results.availableForms.length);
  console.log('Errors:', results.errors.length);
  
  if (results.errors.length > 0) {
    console.log('\nErrors found:');
    results.errors.forEach((error, index) => {
      console.log(`${index + 1}. ${error}`);
    });
  }
  
  return results;
}

function testFormBuilderIntegration() {
  console.log('\n=== Testing FormBuilder Integration ===');
  
  try {
    // Test if FormBuilder is available (this would be in frontend context)
    if (typeof FormBuilder !== 'undefined') {
      console.log('✓ FormBuilder object is available');
      
      // Test FormBuilder methods
      if (typeof FormBuilder.build === 'function') {
        console.log('✓ FormBuilder.build method exists');
      } else {
        console.log('✗ FormBuilder.build method missing');
      }
      
      if (typeof FormBuilder.render === 'function') {
        console.log('✓ FormBuilder.render method exists');
      } else {
        console.log('✗ FormBuilder.render method missing');
      }
      
    } else {
      console.log('✗ FormBuilder object not available (expected in backend context)');
    }
    
  } catch (error) {
    console.log('✗ FormBuilder test error:', error.message);
  }
}

function runAllFormTests() {
  console.log('Starting comprehensive form initialization tests...\n');
  
  const formResults = testFormInitialization();
  testFormBuilderIntegration();
  
  console.log('\n=== Overall Assessment ===');
  const totalTests = 4;
  const passedTests = [
    formResults.serviceRegistration,
    formResults.serviceInitialization,
    formResults.formConfigurationValid,
    formResults.formConfigurationUndefined
  ].filter(Boolean).length;
  
  console.log(`Tests Passed: ${passedTests}/${totalTests}`);
  
  if (passedTests === totalTests && formResults.errors.length === 0) {
    console.log('🎉 All form initialization tests PASSED!');
    return { success: true, message: 'Form initialization is working correctly' };
  } else {
    console.log('⚠️ Some tests failed. Review the errors above.');
    return { success: false, errors: formResults.errors };
  }
}
