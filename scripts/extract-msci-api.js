const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

function extractMSCIApiStructure() {
  console.log('🔍 Extracting MSCI API Structure...\n');
  
  const excelPath = path.join(process.cwd(), 'doc', 'MSCI ESG & CLimate Historical Data', 'MSCI ESG & Climate Historical Data API Catalog.xlsx');
  
  if (!fs.existsSync(excelPath)) {
    console.error('❌ Excel file not found:', excelPath);
    return;
  }
  
  try {
    const workbook = XLSX.readFile(excelPath);
    
    console.log('📊 Excel file loaded successfully');
    console.log('📋 Available sheets:', workbook.SheetNames.join(', '));
    console.log('');
    
    // Analyze each sheet
    workbook.SheetNames.forEach(sheetName => {
      console.log(`📄 Sheet: ${sheetName}`);
      
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      if (jsonData.length > 0) {
        console.log(`   Rows: ${jsonData.length}`);
        console.log(`   Columns: ${jsonData[0] ? jsonData[0].length : 0}`);
        
        // Show headers
        if (jsonData[0]) {
          console.log(`   Headers: ${jsonData[0].slice(0, 5).join(', ')}${jsonData[0].length > 5 ? '...' : ''}`);
        }
        
        // Show sample data
        if (jsonData.length > 1) {
          console.log('   Sample data:');
          jsonData.slice(1, 3).forEach((row, index) => {
            console.log(`     Row ${index + 1}:`, row.slice(0, 3).join(' | '));
          });
        }
        console.log('');
      }
    });
    
    // Save summary
    const summary = {
      sheets: workbook.SheetNames,
      totalSheets: workbook.SheetNames.length,
      authentication: 'OAuth 2.0 (Client Credentials)',
      baseUrl: 'https://api.msci.com',
      version: 'V3',
      documentation: 'ESG Data API V3 Documentation_March2025.pdf'
    };
    
    const summaryPath = path.join(process.cwd(), 'doc', 'MSCI_API_STRUCTURE.json');
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log(`💾 API structure summary saved to: ${summaryPath}`);
    
  } catch (error) {
    console.error('❌ Error reading Excel file:', error.message);
  }
}

if (require.main === module) {
  extractMSCIApiStructure();
}
