/**
 * Test script to verify service initialization fixes
 */
function testServiceInitialization() {
  console.log('=== Testing Service Initialization Fixes ===');
  
  // Test 1: Check if services are properly defined
  console.log('\n1. Checking service definitions:');
  console.log('- StudentFrequencyService:', typeof StudentFrequencyService !== 'undefined' ? '✅ DEFINED' : '❌ UNDEFINED');
  console.log('- GeminiReportService:', typeof GeminiReportService !== 'undefined' ? '✅ DEFINED' : '❌ UNDEFINED');
  console.log('- BackupService:', typeof BackupService !== 'undefined' ? '✅ DEFINED' : '❌ UNDEFINED');
  console.log('- SystemResilienceService:', typeof SystemResilienceService !== 'undefined' ? '✅ DEFINED' : '❌ UNDEFINED');
  
  // Test 2: Check required methods
  console.log('\n2. Checking required methods:');
  
  if (typeof StudentFrequencyService !== 'undefined') {
    console.log('- StudentFrequencyService.authorizeAndRecordAttendance:', 
      typeof StudentFrequencyService.authorizeAndRecordAttendance === 'function' ? '✅ EXISTS' : '❌ MISSING');
  }
  
  if (typeof GeminiReportService !== 'undefined') {
    console.log('- GeminiReportService.generateReport:', 
      typeof GeminiReportService.generateReport === 'function' ? '✅ EXISTS' : '❌ MISSING');
    console.log('- GeminiReportService.generateDiagnosticReport:', 
      typeof GeminiReportService.generateDiagnosticReport === 'function' ? '✅ EXISTS' : '❌ MISSING');
  }
  
  if (typeof BackupService !== 'undefined') {
    console.log('- BackupService.executeBackup:', 
      typeof BackupService.executeBackup === 'function' ? '✅ EXISTS' : '❌ MISSING');
  }
  
  if (typeof SystemResilienceService !== 'undefined') {
    console.log('- SystemResilienceService.runHealthChecks:', 
      typeof SystemResilienceService.runHealthChecks === 'function' ? '✅ EXISTS' : '❌ MISSING');
  }
  
  // Test 3: Run initialization
  console.log('\n3. Testing system initialization:');
  try {
    if (typeof InitializationService !== 'undefined') {
      const result = InitializationService.initialize();
      console.log('- Initialization result:', result.success ? '✅ SUCCESS' : '❌ FAILED');
      console.log('- System state:', result.state || 'UNKNOWN');
      
      if (result.results) {
        console.log('\n4. Service initialization details:');
        ['critical', 'important', 'optional'].forEach(category => {
          if (result.results[category]) {
            result.results[category].forEach(service => {
              const status = service.status === 'success' ? '✅' : '❌';
              console.log(`- ${service.name} (${category}): ${status} ${service.status}`);
              if (service.status === 'failure') {
                console.log(`  Error: ${service.message}`);
              }
            });
          }
        });
      }
    } else {
      console.log('❌ InitializationService not available');
    }
  } catch (error) {
    console.log('❌ Error during initialization:', error.message);
  }
  
  console.log('\n=== Test Complete ===');
}

/**
 * Test specific service validators
 */
function testServiceValidators() {
  console.log('=== Testing Service Validators ===');
  
  // Test AttendanceService (StudentFrequencyService)
  if (typeof StudentFrequencyService !== 'undefined') {
    const hasMethod = typeof StudentFrequencyService.authorizeAndRecordAttendance === 'function';
    console.log('AttendanceService validation:', hasMethod ? '✅ PASS' : '❌ FAIL');
  }
  
  // Test ReportService (GeminiReportService)  
  if (typeof GeminiReportService !== 'undefined') {
    const hasMethod = typeof GeminiReportService.generateReport === 'function';
    console.log('ReportService validation:', hasMethod ? '✅ PASS' : '❌ FAIL');
  }
  
  // Test ConsistencyService (SystemResilienceService)
  if (typeof SystemResilienceService !== 'undefined') {
    const hasMethod = typeof SystemResilienceService.runHealthChecks === 'function';
    console.log('ConsistencyService validation:', hasMethod ? '✅ PASS' : '❌ FAIL');
  }
  
  // Test BackupService
  if (typeof BackupService !== 'undefined') {
    const hasMethod = typeof BackupService.executeBackup === 'function';
    console.log('BackupService validation:', hasMethod ? '✅ PASS' : '❌ FAIL');
  }
  
  // Test FormInitializationService
  if (typeof FormInitializationService !== 'undefined') {
    const hasMethod = typeof FormInitializationService.getFormConfiguration === 'function';
    console.log('FormInitializationService validation:', hasMethod ? '✅ PASS' : '❌ FAIL');
    
    if (hasMethod) {
      // Test valid form configuration
      try {
        const validResult = FormInitializationService.getFormConfiguration('aluno');
        console.log('Valid form config test:', validResult.success ? '✅ PASS' : '❌ FAIL');
      } catch (e) {
        console.log('Valid form config test: ❌ FAIL -', e.message);
      }
      
      // Test undefined form name handling
      try {
        const undefinedResult = FormInitializationService.getFormConfiguration(undefined);
        const handlesUndefined = !undefinedResult.success && undefinedResult.message.includes('undefined');
        console.log('Undefined form name handling:', handlesUndefined ? '✅ PASS' : '❌ FAIL');
      } catch (e) {
        console.log('Undefined form name handling: ❌ FAIL -', e.message);
      }
    }
  } else {
    console.log('FormInitializationService validation: ❌ FAIL - Service not defined');
  }
}

/**
 * Test form initialization comprehensive functionality
 */
function testFormInitializationComprehensive() {
  console.log('\n=== Comprehensive Form Initialization Test ===');
  
  try {
    // Test service registry includes FormInitializationService
    if (typeof ServiceRegistry !== 'undefined') {
      const registry = ServiceRegistry.getRegistry();
      const formService = registry.find(s => s.name === 'FormInitializationService');
      
      if (formService) {
        console.log('✅ FormInitializationService found in registry');
        
        // Test service validator
        const service = formService.service();
        if (service && formService.validator(service)) {
          console.log('✅ FormInitializationService passes validation');
        } else {
          console.log('❌ FormInitializationService fails validation');
        }
      } else {
        console.log('❌ FormInitializationService not found in registry');
      }
    }
    
    // Test all available form configurations
    if (typeof FormInitializationService !== 'undefined') {
      const availableForms = ['aluno', 'rota', 'monitor', 'onibus'];
      console.log('\nTesting all form configurations:');
      
      availableForms.forEach(formName => {
        try {
          const result = FormInitializationService.getFormConfiguration(formName);
          console.log(`Form '${formName}':`, result.success ? '✅ PASS' : '❌ FAIL');
        } catch (e) {
          console.log(`Form '${formName}': ❌ FAIL -`, e.message);
        }
      });
    }
    
  } catch (error) {
    console.log('❌ Comprehensive test failed:', error.message);
  }
}
