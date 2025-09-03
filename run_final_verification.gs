/**
 * Final verification script to test all implemented fixes
 * This script validates that the SIG-TE form initialization errors have been resolved
 */

function runFinalVerification() {
  console.log('=== SIG-TE Final Verification ===');
  console.log('Testing all implemented fixes...\n');
  
  const testResults = {
    timestamp: new Date().toISOString(),
    tests: [],
    summary: {
      passed: 0,
      failed: 0,
      total: 0
    }
  };
  
  function addTest(name, passed, details = '') {
    testResults.tests.push({ name, passed, details });
    testResults.summary.total++;
    if (passed) {
      testResults.summary.passed++;
      console.log(`✅ ${name}`);
    } else {
      testResults.summary.failed++;
      console.log(`❌ ${name}${details ? ': ' + details : ''}`);
    }
  }
  
  // Test 1: FormInitializationService undefined parameter handling
  console.log('1. Testing FormInitializationService fixes:');
  try {
    if (typeof FormInitializationService !== 'undefined') {
      const undefinedResult = FormInitializationService.getFormConfiguration(undefined);
      const handlesUndefined = !undefinedResult.success && undefinedResult.message.includes('undefined');
      addTest('Undefined form name handling', handlesUndefined, 
        handlesUndefined ? '' : 'Still returns success for undefined form names');
      
      const nullResult = FormInitializationService.getFormConfiguration(null);
      const handlesNull = !nullResult.success && nullResult.message.includes('null');
      addTest('Null form name handling', handlesNull);
      
      const validResult = FormInitializationService.getFormConfiguration('aluno');
      addTest('Valid form configuration retrieval', validResult.success);
    } else {
      addTest('FormInitializationService availability', false, 'Service not defined');
    }
  } catch (error) {
    addTest('FormInitializationService error handling', false, error.message);
  }
  
  // Test 2: FormBuilder defensive checks
  console.log('\n2. Testing FormBuilder fixes:');
  try {
    if (typeof FormBuilder !== 'undefined') {
      addTest('FormBuilder object availability', true);
      addTest('FormBuilder.build method exists', typeof FormBuilder.build === 'function');
      
      // Test defensive checks (should not throw errors)
      try {
        FormBuilder.build('test-container', undefined);
        addTest('FormBuilder handles undefined form name', true);
      } catch (error) {
        addTest('FormBuilder handles undefined form name', false, 'Throws error instead of logging');
      }
    } else {
      addTest('FormBuilder availability', false, 'FormBuilder not defined in frontend');
    }
  } catch (error) {
    addTest('FormBuilder testing', false, error.message);
  }
  
  // Test 3: DataService response format fix
  console.log('\n3. Testing DataService fixes:');
  try {
    if (typeof DataService !== 'undefined') {
      const testResult = DataService.getByEntity('ALUNOS_CPF');
      const hasCorrectFormat = testResult && typeof testResult.success === 'boolean';
      addTest('DataService response format', hasCorrectFormat, 
        hasCorrectFormat ? 'Returns {success, data, message} format' : 'Incorrect response format');
      
      if (hasCorrectFormat) {
        addTest('DataService handles missing sheets', 
          !testResult.success || Array.isArray(testResult.data));
      }
    } else {
      addTest('DataService availability', false, 'Service not defined');
    }
  } catch (error) {
    addTest('DataService testing', false, error.message);
  }
  
  // Test 4: Utils service implementation
  console.log('\n4. Testing Utils service:');
  try {
    if (typeof Utils !== 'undefined') {
      addTest('Utils service availability', true);
      addTest('Utils.handleError method', typeof Utils.handleError === 'function');
      addTest('Utils.addTimestamp method', typeof Utils.addTimestamp === 'function');
      
      // Test Utils functionality
      try {
        const errorResult = Utils.handleError('Test error', 'TestFunction');
        addTest('Utils.handleError functionality', 
          errorResult && !errorResult.success && errorResult.message);
        
        const timestampResult = Utils.addTimestamp({ test: 'data' });
        addTest('Utils.addTimestamp functionality', 
          timestampResult && timestampResult.timestamp);
      } catch (error) {
        addTest('Utils method execution', false, error.message);
      }
    } else {
      addTest('Utils service availability', false, 'Service not defined');
    }
  } catch (error) {
    addTest('Utils service testing', false, error.message);
  }
  
  // Test 5: ValidationService schema fixes
  console.log('\n5. Testing ValidationService schema fixes:');
  try {
    if (typeof ValidationService !== 'undefined') {
      const requiredSchemas = ['escolas_cre', 'permissoes_sistema', 'auditoria_logins'];
      requiredSchemas.forEach(schema => {
        try {
          const result = ValidationService.validateSchema(schema, {});
          addTest(`Schema '${schema}' exists`, true);
        } catch (error) {
          if (error.message.includes('Schema not found')) {
            addTest(`Schema '${schema}' exists`, false, 'Schema missing');
          } else {
            addTest(`Schema '${schema}' exists`, true, 'Schema exists but validation failed (expected)');
          }
        }
      });
    } else {
      addTest('ValidationService availability', false, 'Service not defined');
    }
  } catch (error) {
    addTest('ValidationService testing', false, error.message);
  }
  
  // Test 6: Service Registry integration
  console.log('\n6. Testing Service Registry integration:');
  try {
    if (typeof ServiceRegistry !== 'undefined') {
      const registry = ServiceRegistry.getRegistry();
      const formService = registry.find(s => s.name === 'FormInitializationService');
      addTest('FormInitializationService in registry', !!formService);
      
      const utilsService = registry.find(s => s.name === 'Utils');
      addTest('Utils service in registry', !!utilsService);
      
      if (formService) {
        const service = formService.service();
        const isValid = service && formService.validator(service);
        addTest('FormInitializationService validation', isValid);
      }
      
      if (utilsService) {
        const service = utilsService.service();
        const isValid = service && utilsService.validator(service);
        addTest('Utils service validation', isValid);
      }
    } else {
      addTest('ServiceRegistry availability', false, 'Service not defined');
    }
  } catch (error) {
    addTest('ServiceRegistry testing', false, error.message);
  }
  
  // Test 7: System initialization
  console.log('\n7. Testing system initialization:');
  try {
    if (typeof InitializationService !== 'undefined') {
      const initResult = InitializationService.initialize();
      addTest('System initialization', initResult.success, 
        initResult.success ? `State: ${initResult.state}` : initResult.message);
      
      if (initResult.success && initResult.results) {
        const criticalServices = initResult.results.critical || [];
        const failedCritical = criticalServices.filter(s => s.status === 'failure');
        addTest('Critical services initialization', failedCritical.length === 0,
          failedCritical.length > 0 ? `Failed: ${failedCritical.map(s => s.name).join(', ')}` : '');
      }
    } else {
      addTest('InitializationService availability', false, 'Service not defined');
    }
  } catch (error) {
    addTest('System initialization testing', false, error.message);
  }
  
  // Summary
  console.log('\n=== VERIFICATION SUMMARY ===');
  console.log(`Total tests: ${testResults.summary.total}`);
  console.log(`Passed: ${testResults.summary.passed}`);
  console.log(`Failed: ${testResults.summary.failed}`);
  
  const successRate = Math.round((testResults.summary.passed / testResults.summary.total) * 100);
  console.log(`Success rate: ${successRate}%`);
  
  if (testResults.summary.failed === 0) {
    console.log('\n🎉 ALL TESTS PASSED - SIG-TE form initialization errors have been resolved!');
  } else {
    console.log('\n⚠️ Some tests failed - review the issues above');
    console.log('\nFailed tests:');
    testResults.tests.filter(t => !t.passed).forEach(test => {
      console.log(`- ${test.name}${test.details ? ': ' + test.details : ''}`);
    });
  }
  
  return testResults;
}

/**
 * Test the specific original error scenario
 */
function testOriginalErrorScenario() {
  console.log('\n=== Testing Original Error Scenario ===');
  console.log('Reproducing the "Configuration for form \'undefined\' not found" error...\n');
  
  try {
    // This was the original problematic call
    if (typeof FormInitializationService !== 'undefined') {
      const result = FormInitializationService.getFormConfiguration(undefined);
      
      if (!result.success && result.message.includes('undefined')) {
        console.log('✅ Original error is now properly handled');
        console.log(`✅ Error message: "${result.message}"`);
        console.log('✅ System no longer crashes on undefined form names');
        return true;
      } else {
        console.log('❌ Original error is NOT properly handled');
        console.log(`❌ Unexpected result: ${JSON.stringify(result)}`);
        return false;
      }
    } else {
      console.log('❌ FormInitializationService not available');
      return false;
    }
  } catch (error) {
    console.log('❌ Error during test:', error.message);
    return false;
  }
}
