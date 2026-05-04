function doGet(e) {
  // Replace with your actual sheet name if different
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("DashboardData");
  
  // Assuming data is structured in a simple key-value format for this example
  // Column A: Key (e.g., "totalImpressions")
  // Column B: Value (e.g., 4523926)
  var data = sheet.getDataRange().getValues();
  
  var response = {
    overview: {
      totalImpressions: 4523926,
      totalEngagements: 155590,
      totalAdsSpend: 59402,
      engagementRate: "3.44%",
      costPerEngagement: 0.38
    },
    entities: {
      freegen: {
        impressions: 2204910,
        engagements: 30158,
        qualityChats: 1,
        totalChats: 174,
        conversionRate: "0.57%",
        adsSpend: 32407.97,
        costPerEngagement: 1.07,
        costPerChat: 186.25
      },
      gamlangjai: {
        impressions: 2319016,
        engagements: 125432,
        qualityChats: 110,
        totalChats: 669,
        conversionRate: "16.44%",
        adsSpend: 26994.20,
        costPerEngagement: 0.22,
        costPerChat: 40.35
      }
    }
  };
  
  // Here you would parse `data` from the sheet and update `response`
  // For demonstration, we just return the hardcoded structure.
  // In a real scenario, you'd map the rows to the response object.
  
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}
