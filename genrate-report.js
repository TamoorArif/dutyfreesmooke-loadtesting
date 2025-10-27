const fs = require("fs");
const puppeteer = require("puppeteer");

// Read results.json
const results = JSON.parse(fs.readFileSync("results.json", "utf8"));

// Extract metrics
const avg = results.metrics.http_req_duration.avg;
const p90 = results.metrics.http_req_duration["p(90)"];
const p95 = results.metrics.http_req_duration["p(95)"];
const totalReqs = results.metrics.http_reqs.count;
const failRate = results.metrics.http_req_failed.value * 100;
const passRate = 100 - failRate;

// Create HTML
const html = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Duty Free Smoke - Login API Load Test Report</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
<style>
  body { font-family: Arial, sans-serif; background: #fff; color: #222; padding: 20px; line-height: 1.6; max-width: 900px; margin: auto; }
  h1, h2 { color: #111; }
  .section { margin-bottom: 30px; }
  .summary { background: #f5f5f5; padding: 15px; border-radius: 8px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  table, th, td { border: 1px solid #ddd; }
  th, td { padding: 8px 10px; text-align: left; }
  th { background: #eee; }
  .charts { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; flex-wrap: wrap; }
  .chart-container { flex: 1; min-width: 300px; text-align: center; }
  .chart-container canvas { 
    display: block; 
    margin: 0 auto; 
    width: 250px !important; 
    height: 250px !important; 
    aspect-ratio: 1 / 1; 
  }
  footer { text-align: center; font-size: 14px; color: #555; margin-top: 50px; border-top: 1px solid #ccc; padding-top: 10px; }
</style>
</head>
<body>

<h1>Duty Free Smoke - Login API Load Test Report</h1>

<div class="section summary">
  <h2>Test Summary</h2>
  <p><b>Endpoint Tested:</b> https://www.dutyfreesmoke.com/duty/login/authenticate</p>
  <p><b>Total Requests:</b> ${totalReqs}</p>
  <p><b>Request Rate:</b> ${results.metrics.http_reqs.rate.toFixed(2)} req/s</p>
  <p><b>Average Response Time:</b> ${avg.toFixed(2)} ms</p>
  <p><b>90th Percentile:</b> ${p90.toFixed(2)} ms</p>
  <p><b>95th Percentile:</b> ${p95.toFixed(2)} ms</p>
  <p><b>Failure Rate:</b> ${failRate.toFixed(2)}%</p>
</div>

<div class="section">
  <h2>Visual Insights</h2>
  <div class="charts">
    <div class="chart-container">
      <h3>Response Time Distribution</h3>
      <canvas id="responseChart"></canvas>
    </div>
    <div class="chart-container">
      <h3>Pass vs Fail Requests</h3>
      <canvas id="passFailChart"></canvas>
    </div>
  </div>
</div>

<div class="section">
  <h2>Checks Summary</h2>
  <table>
    <tr><th>Check Name</th><th>Passes</th><th>Fails</th></tr>
    ${Object.values(results.root_group.checks)
      .map(c => `<tr><td>${c.name}</td><td>${c.passes}</td><td>${c.fails}</td></tr>`)
      .join("")}
  </table>
</div>

<div class="section">
  <h2>Virtual Users (VUs)</h2>
  <p><b>Active Users:</b> ${results.metrics.vus.value}</p>
  <p><b>Min Users:</b> ${results.metrics.vus.min}</p>
  <p><b>Max Users:</b> ${results.metrics.vus.max}</p>
  <p><b>Configured Limit:</b> ${results.metrics.vus_max.value}</p>
  <p>This test started with ${results.metrics.vus.min} users and scaled up to ${results.metrics.vus_max.value}. 
  During the test, peak concurrency reached ${results.metrics.vus.max}, and ${results.metrics.vus.value} were active at the end.</p>
</div>

<div class="section">
  <h2>Key Issues</h2>
  <ul>
    <li>Login API has <b>${failRate.toFixed(1)}%</b> failure rate — most requests did not respond correctly.</li>
    <li>Average response time (<b>${(avg / 1000).toFixed(2)}s</b>) is slow for a login endpoint.</li>
    <li>Only ${results.root_group.checks["Login API Status is 200"].passes} requests succeeded with HTTP 200.</li>
    <li>Backend processing time is high — waiting time around 1.8s on average.</li>
  </ul>
</div>

<div class="section">
  <h2>Improvement Suggestions</h2>
  <ul>
    <li>Optimize login API logic — consider caching or reducing DB calls.</li>
    <li>Check authentication service or database latency.</li>
    <li>Use load balancers or horizontal scaling for concurrent logins.</li>
    <li>Investigate timeouts or API rate limits causing 98% failures.</li>
  </ul>
</div>

<footer>
  <p>Test Conducted by: <b>Tamoor Arif</b> – QA Engineer</p>
</footer>

<script>
const ctx1 = document.getElementById('responseChart').getContext('2d');
new Chart(ctx1, {
  type: 'bar',
  data: {
    labels: ['Average', 'P(90)', 'P(95)'],
    datasets: [{
      label: 'Response Time (ms)',
      data: [${avg.toFixed(2)}, ${p90.toFixed(2)}, ${p95.toFixed(2)}],
      backgroundColor: ['#4CAF50', '#FFC107', '#F44336']
    }]
  },
  options: {
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, title: { display: true, text: 'Milliseconds' } } }
  }
});

const ctx2 = document.getElementById('passFailChart').getContext('2d');
new Chart(ctx2, {
  type: 'doughnut',
  data: {
    labels: ['Passed', 'Failed'],
    datasets: [{
      data: [${passRate.toFixed(2)}, ${failRate.toFixed(2)}],
      backgroundColor: ['#4CAF50', '#F44336']
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    aspectRatio: 1,
    plugins: { legend: { position: 'bottom' } },
  }
});
</script>

</body>
</html>
`;

// Save HTML file
fs.writeFileSync("LoginAPI_Report.html", html);
console.log("✅ HTML report generated: LoginAPI_Report.html");

// Generate PDF using puppeteer
(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });
  await page.pdf({
    path: "LoginAPI_Report.pdf",
    format: "A4",
    printBackground: true,
    margin: { top: "20mm", bottom: "20mm" }
  });
  await browser.close();
  console.log("✅ PDF report generated: LoginAPI_Report.pdf");
})();
 