/**
 * Comprehensive system verification script
 * Tests all critical services and their initialization status
 */

function verifySystemStatus() {
  console.log('=== SIG-TE System Status Verification ===');
  
  const results = {
    timestamp: new Date().toISOString(),
    services: {},
    critical_issues: [],
    warnings: [],
    success_count: 0,
    total_count: 0
  };
  
  // Define critical services to check
  const criticalServices = [
    { name: 'InitializationService', methods: ['initialize'] },
    { name: 'ServiceRegistry', methods: ['getRegistry', 'validateServices'] },
    { name: 'FormInitializationService', methods: ['getFormConfiguration'] },
    { name: 'DataService', methods: ['getByEntity'] },
    { name: 'ValidationService', methods: ['validateSchema'] },
    { name: 'Utils', methods: ['handleError', 'addTimestamp'] },
    { name: 'LoggerService', methods: ['logEvent'] }
  ];
  
  console.log('\n1. Testing Critical Services:');
  
  criticalServices.forEach(serviceInfo => {
    results.total_count++;
    const serviceName = serviceInfo.name;
    
    try {
      // Check if service exists
      const service = eval(serviceName);
      if (!service) {
        results.critical_issues.push(`${serviceName} is undefined`);
        results.services[serviceName] = { status: 'MISSING', methods: {} };
        console.log(`❌ ${serviceName}: MISSING`);
        return;
      }
      
      // Check required methods
      const methodResults = {};
      let allMethodsExist = true;
      
      serviceInfo.methods.forEach(methodName => {
        const methodExists = typeof service[methodName] === 'function';
        methodResults[methodName] = methodExists;
        if (!methodExists) {
          allMethodsExist = false;
          results.warnings.push(`${serviceName}.${methodName} method missing`);
        }
      });
      
      if (allMethodsExist) {
        results.success_count++;
        results.services[serviceName] = { status: 'OK', methods: methodResults };
        console.log(`✅ ${serviceName}: OK`);
      } else {
        results.services[serviceName] = { status: 'PARTIAL', methods: methodResults };
        console.log(`⚠️ ${serviceName}: PARTIAL (missing methods)`);
      }
      
    } catch (error) {
      results.critical_issues.push(`${serviceName}: ${error.message}`);
      results.services[serviceName] = { status: 'ERROR', error: error.message };
      console.log(`❌ ${serviceName}: ERROR - ${error.message}`);
    }
  });
  
  console.log('\n2. Testing System Initialization:');
  
  try {
    if (typeof InitializationService !== 'undefined') {
      const initResult = InitializationService.initialize();
      if (initResult.success) {
        console.log('✅ System initialization: SUCCESS');
        results.initialization = { status: 'SUCCESS', state: initResult.state };
        
        if (initResult.results) {
          console.log('\n3. Service Registry Status:');
          ['critical', 'important', 'optional'].forEach(category => {
            if (initResult.results[category]) {
              initResult.results[category].forEach(service => {
                const status = service.status === 'success' ? '✅' : '❌';
                console.log(`${status} ${service.name} (${category}): ${service.status}`);
                if (service.status === 'failure') {
                  results.critical_issues.push(`Service ${service.name}: ${service.message}`);
                }
              });
            }
          });
        }
      } else {
        console.log('❌ System initialization: FAILED');
        results.initialization = { status: 'FAILED', error: initResult.message };
        results.critical_issues.push(`System initialization failed: ${initResult.message}`);
      }
    } else {
      console.log('❌ InitializationService not available');
      results.critical_issues.push('InitializationService not available');
    }
  } catch (error) {
    console.log(`❌ Initialization error: ${error.message}`);
    results.critical_issues.push(`Initialization error: ${error.message}`);
  }
  
  console.log('\n4. Testing Form Configuration Fix:');
  
  try {
    if (typeof FormInitializationService !== 'undefined') {
      // Test valid form
      const validResult = FormInitializationService.getFormConfiguration('aluno');
      console.log(`Valid form test: ${validResult.success ? '✅ PASS' : '❌ FAIL'}`);
      
      // Test undefined handling (the original bug)
      const undefinedResult = FormInitializationService.getFormConfiguration(undefined);
      const handlesUndefined = !undefinedResult.success && undefinedResult.message.includes('undefined');
      console.log(`Undefined form handling: ${handlesUndefined ? '✅ FIXED' : '❌ STILL BROKEN'}`);
      
      if (!handlesUndefined) {
        results.critical_issues.push('Form undefined error not properly handled');
      }
    }
  } catch (error) {
    console.log(`❌ Form test error: ${error.message}`);
    results.critical_issues.push(`Form test error: ${error.message}`);
  }
  
  console.log('\n5. Testing Data Service Fix:');
  
  try {
    if (typeof DataService !== 'undefined') {
      // Test data retrieval with proper response format
      const testResult = DataService.getByEntity('ALUNOS_CPF');
      const hasCorrectFormat = testResult && typeof testResult.success === 'boolean';
      console.log(`Data service format: ${hasCorrectFormat ? '✅ CORRECT' : '❌ INCORRECT'}`);
      
      if (!hasCorrectFormat) {
        results.critical_issues.push('DataService not returning proper response format');
      }
    }
  } catch (error) {
    console.log(`❌ Data service test error: ${error.message}`);
    results.critical_issues.push(`Data service test error: ${error.message}`);
  }
  
  // Summary
  console.log('\n=== SUMMARY ===');
  console.log(`Services tested: ${results.total_count}`);
  console.log(`Services OK: ${results.success_count}`);
  console.log(`Critical issues: ${results.critical_issues.length}`);
  console.log(`Warnings: ${results.warnings.length}`);
  
  if (results.critical_issues.length === 0) {
    console.log('🎉 SYSTEM STATUS: HEALTHY');
  } else {
    console.log('⚠️ SYSTEM STATUS: ISSUES DETECTED');
    console.log('\nCritical Issues:');
    results.critical_issues.forEach(issue => console.log(`- ${issue}`));
  }
  
  if (results.warnings.length > 0) {
    console.log('\nWarnings:');
    results.warnings.forEach(warning => console.log(`- ${warning}`));
  }
  
  return results;
}

/**
 * Quick health check for the most critical functionality
 */
function quickHealthCheck() {
  console.log('=== Quick Health Check ===');
  
  const checks = [
    {
      name: 'FormBuilder availability',
      test: () => typeof FormBuilder !== 'undefined' && typeof FormBuilder.build === 'function'
    },
    {
      name: 'Form configuration retrieval',
      test: () => {
        if (typeof FormInitializationService === 'undefined') return false;
        const result = FormInitializationService.getFormConfiguration('aluno');
        return result && result.success;
      }
    },
    {
      name: 'Undefined form handling',
      test: () => {
        if (typeof FormInitializationService === 'undefined') return false;
        const result = FormInitializationService.getFormConfiguration(undefined);
        return result && !result.success && result.message.includes('undefined');
      }
    },
    {
      name: 'Data service response format',
      test: () => {
        if (typeof DataService === 'undefined') return false;
        const result = DataService.getByEntity('test');
        return result && typeof result.success === 'boolean';
      }
    },
    {
      name: 'Utils service availability',
      test: () => typeof Utils !== 'undefined' && typeof Utils.handleError === 'function'
    }
  ];
  
  let passed = 0;
  checks.forEach(check => {
    try {
      const result = check.test();
      console.log(`${result ? '✅' : '❌'} ${check.name}`);
      if (result) passed++;
    } catch (error) {
      console.log(`❌ ${check.name} (error: ${error.message})`);
    }
  });
  
  console.log(`\nHealth Score: ${passed}/${checks.length} (${Math.round(passed/checks.length*100)}%)`);
  return { passed, total: checks.length, score: passed/checks.length };
}
