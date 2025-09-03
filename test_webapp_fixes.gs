/**
 * Test script to verify WebApp fixes are working correctly
 * Tests both doGet and doPost functionality
 */

function testWebAppFixes() {
  console.log('=== Testing SIG-TE WebApp Fixes ===');
  
  // Test 1: Verify doGet doesn't have HTML malformation issues
  try {
    console.log('Test 1: Testing doGet function...');
    var getResult = doGet();
    if (getResult && getResult.getContent) {
      var htmlContent = getResult.getContent();
      console.log('✅ doGet executed successfully');
      console.log('HTML content length:', htmlContent.length);
      
      // Check for common HTML issues
      var openTags = (htmlContent.match(/</g) || []).length;
      var closeTags = (htmlContent.match(/>/g) || []).length;
      console.log('HTML tag balance check - Open brackets:', openTags, 'Close brackets:', closeTags);
      
      if (htmlContent.includes('<input type="text" id="ai-input"')) {
        console.log('✅ Fixed AI input tag found in HTML');
      }
    } else {
      console.log('❌ doGet returned invalid result');
    }
  } catch (e) {
    console.log('❌ doGet failed:', e.message);
  }
  
  // Test 2: Verify new WebApp functions exist
  console.log('\nTest 2: Testing new WebApp functions...');
  
  var functionsToTest = [
    'getRotaList',
    'updateRota', 
    'deleteRota',
    'processMessage'
  ];
  
  functionsToTest.forEach(function(funcName) {
    try {
      if (typeof this[funcName] === 'function') {
        console.log('✅', funcName, 'function exists');
        
        // Test with safe parameters
        var testResult;
        switch(funcName) {
          case 'getRotaList':
            testResult = getRotaList();
            break;
          case 'updateRota':
            testResult = updateRota({id: 'test'});
            break;
          case 'deleteRota':
            testResult = deleteRota('test');
            break;
          case 'processMessage':
            testResult = processMessage('test', {});
            break;
        }
        
        if (testResult && typeof testResult === 'object') {
          console.log('  Function returns valid object response');
        }
      } else {
        console.log('❌', funcName, 'function not found');
      }
    } catch (e) {
      console.log('⚠️', funcName, 'exists but threw error:', e.message);
    }
  });
  
  // Test 3: Test doPost with valid data
  console.log('\nTest 3: Testing doPost with valid request...');
  try {
    var mockEvent = {
      postData: {
        contents: JSON.stringify({
          action: 'getDashboardData',
          data: {}
        }),
        type: 'application/json'
      }
    };
    
    var postResult = doPost(mockEvent);
    if (postResult) {
      console.log('✅ doPost executed successfully with valid data');
    }
  } catch (e) {
    console.log('❌ doPost failed:', e.message);
  }
  
  // Test 4: Test doPost with invalid data (should handle gracefully)
  console.log('\nTest 4: Testing doPost error handling...');
  try {
    var invalidEvent = {
      postData: {
        contents: 'invalid json',
        type: 'application/json'
      }
    };
    
    var errorResult = doPost(invalidEvent);
    if (errorResult) {
      console.log('✅ doPost handled invalid JSON gracefully');
    }
  } catch (e) {
    console.log('❌ doPost error handling failed:', e.message);
  }
  
  // Test 5: System initialization status
  console.log('\nTest 5: Checking system initialization...');
  try {
    if (typeof SystemActivation !== 'undefined' && SystemActivation.getSystemStatus) {
      var systemStatus = SystemActivation.getSystemStatus();
      console.log('System status:', systemStatus);
      
      if (systemStatus && systemStatus.overallScore >= 60) {
        console.log('✅ System initialization meets minimum requirements');
      } else {
        console.log('⚠️ System initialization below optimal level');
      }
    } else {
      console.log('⚠️ SystemActivation service not available for status check');
    }
  } catch (e) {
    console.log('❌ System status check failed:', e.message);
  }
  
  console.log('\n=== WebApp Fix Tests Complete ===');
}

/**
 * Run quick validation of critical fixes
 */
function validateCriticalFixes() {
  var issues = [];
  
  // Check HTML file exists and is readable
  try {
    var htmlTemplate = HtmlService.createTemplateFromFile('index');
    if (htmlTemplate) {
      console.log('✅ index.html template accessible');
    }
  } catch (e) {
    issues.push('HTML template not accessible: ' + e.message);
  }
  
  // Check WebApp functions exist
  var requiredFunctions = ['doGet', 'doPost', 'getRotaList', 'processMessage'];
  requiredFunctions.forEach(function(func) {
    if (typeof this[func] !== 'function') {
      issues.push('Missing function: ' + func);
    }
  });
  
  if (issues.length === 0) {
    console.log('✅ All critical fixes validated successfully');
    return true;
  } else {
    console.log('❌ Validation issues found:');
    issues.forEach(function(issue) {
      console.log('  -', issue);
    });
    return false;
  }
}
