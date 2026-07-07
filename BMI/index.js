const API_BASE_URL = 'http://localhost:5000/api';
console.log('API_BASE_URL', API_BASE_URL);
const bmiForm = document.getElementById('bmiForm');
const feedback = document.getElementById('feedback');
const resultCard = document.getElementById('resultCard');
const bmiValue = document.getElementById('bmiValue');
const bmiCategory = document.getElementById('bmiCategory');
const riskLevel = document.getElementById('riskLevel');
const populationBadge = document.getElementById('populationBadge');
const riskDescription = document.getElementById('riskDescription');
const recommendations = document.getElementById('recommendations');
const challengeSection = document.getElementById('challengeSection');
const challengeTitle = document.getElementById('challengeTitle');
const challengeText = document.getElementById('challengeText');
const newChallengeButton = document.getElementById('newChallenge');
const saveRecordButton = document.getElementById('saveRecord');
const downloadReportButton = document.getElementById('downloadReport');
const resetFormButton = document.getElementById('resetForm');
const themeToggle = document.getElementById('themeToggle');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const refreshHistoryButton = document.getElementById('refreshHistory');
const exportCsvButton = document.getElementById('exportCsv');
const historyBody = document.getElementById('historyBody');
const totalRecords = document.getElementById('totalRecords');
const averageBmi = document.getElementById('averageBmi');
const highRiskCount = document.getElementById('highRiskCount');
const asianCount = document.getElementById('asianCount');
const contactForm = document.getElementById('contactForm');
const toastElement = document.getElementById('toast');
const scrollHistory = document.getElementById('scrollHistory');

let latestRecord = null;
let historyRecords = [];
let riskChart = null;

const showToast = (message) => {
  toastElement.textContent = message;
  toastElement.classList.add('visible');
  setTimeout(() => toastElement.classList.remove('visible'), 2800);
};

const getInputValue = (id) => document.getElementById(id).value;

const parseNumber = (value) => {
  const number = parseFloat(value);
  return Number.isFinite(number) ? number : 0;
};

const parseJsonResponse = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`Invalid JSON response from server: ${text}`);
  }
};

const convertHeightToMeters = (value, unit) => {
  if (unit === 'cm') return value / 100;
  if (unit === 'm') return value;
  if (unit === 'ft') return value * 0.3048;
  return 0;
};

const convertWeightToKg = (value, unit) => {
  if (unit === 'kg') return value;
  if (unit === 'lb') return value * 0.45359237;
  return 0;
};

const convertWaistToCm = (value, unit) => {
  if (unit === 'cm') return value;
  if (unit === 'in') return value * 2.54;
  return 0;
};

const classifyBMI = (bmi, population) => {
  if (population === 'asian') {
    if (bmi < 18.5) return 'Underweight';
    if (bmi <= 22.9) return 'Normal';
    if (bmi <= 27.4) return 'At Risk';
    if (bmi <= 27.5) return 'Obese I';
    return 'Obese II';
  }
  if (bmi < 18.5) return 'Underweight';
  if (bmi <= 24.9) return 'Normal';
  if (bmi <= 29.9) return 'Overweight';
  return 'Obese';
};

const determineRisk = (bmi, waist, gender) => {
  const waistThreshold = gender === 'female' ? 80 : gender === 'male' ? 90 : 85;
  const waistScore = waist >= waistThreshold ? 1 : 0;
  const bmiScore = bmi >= 30 ? 3 : bmi >= 27 ? 2 : bmi >= 23 ? 1 : 0;
  const score = waistScore + bmiScore;

  if (score >= 4) return { level: 'Very High', color: '#e74c3c', description: 'Very high cardiometabolic risk. Immediate lifestyle review is advised.' };
  if (score >= 3) return { level: 'High', color: '#f39c12', description: 'High risk. Focus on diet, exercise, and clinical evaluation.' };
  if (score >= 2) return { level: 'Moderate', color: '#1d6fa5', description: 'Moderate risk. Maintain healthy routines and monitor progress.' };
  return { level: 'Low', color: '#2ecc71', description: 'Low risk. Continue healthy habits and regular checkups.' };
};

const buildRecommendations = (category, riskLevel) => {
  const tips = [];
  if (category.toLowerCase().includes('underweight')) {
    tips.push('Increase nutrient-dense meals: nuts, yogurt, and smoothies.');
  }
  if (category.toLowerCase().includes('normal')) {
    tips.push('Maintain balanced nutrition and regular physical activity.');
  }
  if (category.toLowerCase().includes('overweight') || category.toLowerCase().includes('obese')) {
    tips.push('Reduce refined sugar and processed foods.');
    tips.push('Add daily walking and resistance exercises.');
  }
  if (riskLevel === 'High' || riskLevel === 'Very High') {
    tips.unshift('Consult a healthcare professional for personalized guidance.');
  }
  return tips;
};

const getWellnessChallenges = (riskLevel, category) => {
  const challenges = {
    Low: [
      'Keep the momentum: walk 30 minutes today and hydrate well.',
      'Add one extra serving of vegetables to your meals today.',
      'Practice mindful breathing for 5 minutes after meals.'
    ],
    Moderate: [
      'Try a 20-minute brisk walk and replace soda with water.',
      'Choose lean protein and whole grains for your next meal.',
      'Swap one snack for a fruit or vegetable today.'
    ],
    High: [
      'Aim for 30 minutes of activity and reduce added sugars today.',
      'Plan three balanced meals and limit snacks after dinner.',
      'Take a short walk after each meal to support digestion.'
    ],
    'Very High': [
      'Start with a 15-minute gentle walk and drink an extra glass of water.',
      'Focus on vegetables, lean protein, and skip processed snacks today.',
      'Try a short bodyweight routine: squats, lunges, and calf raises.'
    ]
  };

  const categoryBonus = category.toLowerCase().includes('underweight')
    ? ' Add a nutrient-rich smoothie or snack to your day.'
    : '';

  const list = challenges[riskLevel] || challenges.Moderate;
  const challenge = list[Math.floor(Math.random() * list.length)];
  return challenge + categoryBonus;
};

const renderChallenge = (record) => {
  if (!record || !challengeSection) return;
  const title = record.riskLevel === 'Very High'
    ? '30-Day Heart Habit Challenge'
    : `${record.riskLevel} Wellness Challenge`;

  challengeTitle.textContent = title;
  challengeText.textContent = getWellnessChallenges(record.riskLevel, record.bmiCategory);
  challengeSection.hidden = false;
};

const validateForm = (formData) => {
  if (!formData.patientName.trim()) return 'Patient name is required.';
  if (!formData.age || formData.age < 5 || formData.age > 120) return 'Age must be between 5 and 120.';
  if (!formData.gender) return 'Gender is required.';
  if (!formData.population) return 'Population standard is required.';
  if (!formData.height || formData.height <= 0) return 'Height must be greater than zero.';
  if (!formData.weight || formData.weight <= 0) return 'Weight must be greater than zero.';
  if (!formData.waist || formData.waist <= 0) return 'Waist circumference must be greater than zero.';
  return null;
};

const renderResult = (record) => {
  bmiValue.textContent = record.bmi.toFixed(2);
  bmiCategory.textContent = record.bmiCategory;
  riskLevel.textContent = record.riskLevel;
  populationBadge.textContent = record.population === 'asian' ? 'Asian Standard' : 'WHO Standard';
  riskDescription.textContent = record.riskDescription;
  riskLevel.style.color = record.riskColor;
  recommendations.innerHTML = record.tips.map((tip) => `<div class="recommendation-card">${tip}</div>`).join('');
  latestRecord = record;
};

const updateDashboard = () => {
  const total = historyRecords.length;
  const average = total ? historyRecords.reduce((sum, item) => sum + item.bmi, 0) / total : 0;
  const highRisk = historyRecords.filter((item) => item.riskLevel === 'High' || item.riskLevel === 'Very High').length;
  const asian = historyRecords.filter((item) => item.population === 'asian').length;

  totalRecords.textContent = total;
  averageBmi.textContent = average ? average.toFixed(2) : '0.00';
  highRiskCount.textContent = highRisk;
  asianCount.textContent = asian;

  const labels = ['Low', 'Moderate', 'High', 'Very High'];
  const counts = labels.map((label) => historyRecords.filter((item) => item.riskLevel === label).length);

  try {
    const canvas = document.getElementById('riskChart');
    if (!canvas || typeof Chart === 'undefined') {
      console.warn('Chart.js is not available. Skipping dashboard chart rendering.');
      return;
    }

    if (!riskChart) {
      const ctx = canvas.getContext('2d');
      riskChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: counts,
            backgroundColor: ['#2ecc71', '#1d6fa5', '#f39c12', '#e74c3c'],
            borderColor: 'rgba(255,255,255,0.2)',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom', labels: { color: document.body.classList.contains('dark') ? '#e8f1ff' : '#102a43' } }
          }
        }
      });
    } else {
      riskChart.data.datasets[0].data = counts;
      riskChart.update();
    }
  } catch (chartError) {
    console.error('Chart render failed:', chartError);
  }
};

const renderHistory = () => {
  const searchText = searchInput.value.trim().toLowerCase();
  const sortedRecords = [...historyRecords];

  if (sortSelect.value === 'oldest') sortedRecords.reverse();
  if (sortSelect.value === 'highest') sortedRecords.sort((a, b) => b.bmi - a.bmi);
  if (sortSelect.value === 'lowest') sortedRecords.sort((a, b) => a.bmi - b.bmi);

  const filtered = sortedRecords.filter((record) => record.patientName.toLowerCase().includes(searchText));

  historyBody.innerHTML = filtered.length
    ? filtered.map((record) => `
      <tr>
        <td>${record.patientName}</td>
        <td>${record.age}</td>
        <td>${record.bmi.toFixed(2)}</td>
        <td>${record.bmiCategory}</td>
        <td>${record.riskLevel}</td>
        <td>${new Date(record.createdAt).toLocaleDateString()}</td>
        <td>
          <button type="button" class="action-view" data-id="${record.id}">View</button>
          <button type="button" class="action-delete" data-id="${record.id}">Delete</button>
        </td>
      </tr>
    `).join('')
    : '<tr><td colspan="7">No records found.</td></tr>';
};

historyBody.addEventListener('click', async (event) => {
  const viewButton = event.target.closest('.action-view');
  const deleteButton = event.target.closest('.action-delete');
  if (viewButton) {
    const id = viewButton.dataset.id;
    if (id) {
      const record = historyRecords.find((entry) => entry.id === id);
      if (record) {
        renderResult(record);
        window.location.hash = '#calculator';
        showToast('Record loaded into the result card.');
      }
    }
    return;
  }

  if (deleteButton) {
    const id = deleteButton.dataset.id;
    if (!id) return;
    if (!confirm('Delete this record permanently?')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/history/${id}`, { method: 'DELETE' });
      const payload = await parseJsonResponse(response);
      if (!response.ok) throw new Error(payload?.error || 'Delete failed');
      historyRecords = historyRecords.filter((entry) => entry.id !== id);
      renderHistory();
      updateDashboard();
      showToast('Record deleted successfully.');
    } catch (error) {
      console.error('Deletion error:', error);
      showToast(error.message || 'Could not delete record.');
    }
  }
});

const fetchHistory = async () => {
  try {
    console.log('fetchHistory from', `${API_BASE_URL}/history`);
    const response = await fetch(`${API_BASE_URL}/history`);
    const payload = await parseJsonResponse(response);
    if (!response.ok) {
      throw new Error(payload?.error || 'Unable to load history.');
    }
    historyRecords = payload.records || [];
    renderHistory();
    updateDashboard();
    showToast('History loaded successfully.');
  } catch (error) {
    console.error('History fetch failed:', error);
    historyBody.innerHTML = `<tr><td colspan="7">Unable to load history: ${error.message}</td></tr>`;
    totalRecords.textContent = '0';
    averageBmi.textContent = '0.00';
    highRiskCount.textContent = '0';
    asianCount.textContent = '0';
    showToast(error.message || 'Failed to fetch history.');
  }
};

// Legacy handlers kept for backward compatibility if needed.
window.viewRecord = (id) => {
  const record = historyRecords.find((entry) => entry.id === id);
  if (!record) return;
  renderResult(record);
  window.location.hash = '#calculator';
  showToast('Record loaded into the result card.');
};

window.deleteRecord = async (id) => {
  if (!confirm('Delete this record permanently?')) return;
  try {
    const response = await fetch(`${API_BASE_URL}/history/${id}`, { method: 'DELETE' });
    const payload = await parseJsonResponse(response);
    if (!response.ok) throw new Error(payload?.error || 'Delete failed');
    historyRecords = historyRecords.filter((entry) => entry.id !== id);
    renderHistory();
    updateDashboard();
    showToast('Record deleted successfully.');
  } catch (error) {
    console.error(error);
    showToast(error.message || 'Could not delete record.');
  }
};

const saveRecord = async () => {
  if (!latestRecord) {
    showToast('Calculate first before saving a record.');
    return;
  }
  try {
    console.log('saveRecord to', `${API_BASE_URL}/bmi/calculate`, latestRecord);
    const response = await fetch(`${API_BASE_URL}/bmi/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(latestRecord)
    });
    const data = await parseJsonResponse(response);
    if (!response.ok) {
      throw new Error(data?.error || 'Save failed.');
    }
    latestRecord = data.record;
    await fetchHistory();
    showToast('Record saved successfully.');
  } catch (error) {
    console.error('Save failed:', error);
    showToast(error.message || 'Unable to save record.');
  }
};

const downloadReport = () => {
  if (!latestRecord) {
    showToast('No record available to download.');
    return;
  }
  const report = `HealthRisk AI Report\n\nName: ${latestRecord.patientName}\nAge: ${latestRecord.age}\nGender: ${latestRecord.gender}\nPopulation: ${latestRecord.population}\nBMI: ${latestRecord.bmi.toFixed(2)}\nCategory: ${latestRecord.bmiCategory}\nRisk Level: ${latestRecord.riskLevel}\nRecommendation: ${latestRecord.recommendation}\nTips:\n- ${latestRecord.tips.join('\n- ')}\n\nDisclaimer: Educational guidance only.`;
  const blob = new Blob([report], { type: 'text/plain' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${latestRecord.patientName.replace(/\s+/g, '_')}_HealthRisk_Report.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Report downloaded.');
};

const exportCsv = () => {
  if (!historyRecords.length) {
    showToast('No history records to export.');
    return;
  }
  const header = ['Name', 'Age', 'Gender', 'Population', 'BMI', 'Category', 'Risk', 'Date'];
  const rows = historyRecords.map((record) => [
    record.patientName,
    record.age,
    record.gender,
    record.population,
    record.bmi.toFixed(2),
    record.bmiCategory,
    record.riskLevel,
    new Date(record.createdAt).toLocaleString()
  ]);
  const csvContent = [header, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'healthrisk_history.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('CSV export ready.');
};

const resetForm = () => {
  bmiForm.reset();
  feedback.textContent = '';
  bmiValue.textContent = '0.00';
  bmiCategory.textContent = '-';
  riskLevel.textContent = '-';
  riskDescription.textContent = 'Complete the calculator to see details.';
  recommendations.innerHTML = '';
  populationBadge.textContent = 'WHO';
  latestRecord = null;
  if (challengeSection) {
    challengeSection.hidden = true;
  }
};

const submitContact = (event) => {
  event.preventDefault();
  const name = getInputValue('contactName').trim();
  const email = getInputValue('contactEmail').trim();
  const message = getInputValue('contactMessage').trim();
  const contactFeedback = document.getElementById('contactFeedback');
  if (!name || !email || !message) {
    contactFeedback.textContent = 'Please complete all fields before submitting.';
    return;
  }
  contactFeedback.textContent = 'Thank you for your message! We will respond soon.';
  contactForm.reset();
  showToast('Message sent successfully.');
};

const syncTheme = () => {
  const mode = localStorage.getItem('healthrisk-theme') || 'light';
  document.body.classList.toggle('dark', mode === 'dark');
  themeToggle.textContent = mode === 'dark' ? '☀️' : '🌙';
};

const toggleTheme = () => {
  const nextMode = document.body.classList.contains('dark') ? 'light' : 'dark';
  localStorage.setItem('healthrisk-theme', nextMode);
  syncTheme();
  if (riskChart) riskChart.update();
};

bmiForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  feedback.textContent = '';

  const record = {
    patientName: getInputValue('patientName'),
    age: parseInt(getInputValue('age'), 10),
    gender: getInputValue('gender'),
    population: getInputValue('population'),
    height: parseNumber(getInputValue('height')),
    heightUnit: getInputValue('heightUnit'),
    weight: parseNumber(getInputValue('weight')),
    weightUnit: getInputValue('weightUnit'),
    waist: parseNumber(getInputValue('waist')),
    waistUnit: getInputValue('waistUnit')
  };

  const error = validateForm(record);
  if (error) {
    feedback.textContent = error;
    return;
  }

  const heightMeters = convertHeightToMeters(record.height, record.heightUnit);
  const weightKg = convertWeightToKg(record.weight, record.weightUnit);
  const waistCm = convertWaistToCm(record.waist, record.waistUnit);
  const bmi = Number((weightKg / (heightMeters * heightMeters)).toFixed(2));
  const category = classifyBMI(bmi, record.population);
  const risk = determineRisk(bmi, waistCm, record.gender);
  const tips = buildRecommendations(category, risk.level);

  const result = {
    ...record,
    bmi,
    bmiCategory: category,
    riskLevel: risk.level,
    riskColor: risk.color,
    riskDescription: risk.description,
    recommendation: `Your BMI is ${bmi.toFixed(2)} and risk level is ${risk.level}.`,
    tips,
    createdAt: new Date().toISOString()
  };

  renderResult(result);
  renderChallenge(result);
  showToast('BMI calculated successfully. Save to history when ready.');
});

newChallengeButton?.addEventListener('click', () => {
  if (!latestRecord) {
    showToast('Calculate first to generate a new challenge.');
    return;
  }
  renderChallenge(latestRecord);
});

saveRecordButton.addEventListener('click', saveRecord);
downloadReportButton.addEventListener('click', downloadReport);
resetFormButton.addEventListener('click', resetForm);
refreshHistoryButton.addEventListener('click', fetchHistory);
exportCsvButton.addEventListener('click', exportCsv);
searchInput.addEventListener('input', renderHistory);
sortSelect.addEventListener('change', renderHistory);
contactForm.addEventListener('submit', submitContact);
themeToggle.addEventListener('click', toggleTheme);
scrollHistory.addEventListener('click', () => document.getElementById('history').scrollIntoView({ behavior: 'smooth' }));

window.addEventListener('DOMContentLoaded', () => {
  syncTheme();
  fetchHistory();
});
