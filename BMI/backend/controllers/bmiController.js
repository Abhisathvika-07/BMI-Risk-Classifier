const firebaseService = require('../services/firebaseService');

const WHO_THRESHOLDS = {
  underweight: 18.5,
  normal: 24.9,
  overweight: 29.9,
  obese: 30
};

const ASIAN_THRESHOLDS = {
  underweight: 18.5,
  normal: 22.9,
  atRisk: 23,
  obeseI: 27.4,
  obeseII: 27.5
};

const WAIST_THRESHOLD = {
  male: 90,
  female: 80,
  other: 85
};

const parseValue = (value) => {
  const parsed = parseFloat(String(value).trim());
  return Number.isFinite(parsed) ? parsed : null;
};

const convertHeightToMeters = (value, unit) => {
  if (unit === 'cm') return value / 100;
  if (unit === 'm') return value;
  if (unit === 'ft') return value * 0.3048;
  return null;
};

const convertWeightToKg = (value, unit) => {
  if (unit === 'kg') return value;
  if (unit === 'lb') return value * 0.45359237;
  return null;
};

const convertWaistToCm = (value, unit) => {
  if (unit === 'cm') return value;
  if (unit === 'in') return value * 2.54;
  return null;
};

const classifyBMI = (bmi, population) => {
  if (population === 'asian') {
    if (bmi < ASIAN_THRESHOLDS.underweight) return 'Underweight';
    if (bmi <= ASIAN_THRESHOLDS.normal) return 'Normal';
    if (bmi < ASIAN_THRESHOLDS.obeseI) return 'At Risk';
    if (bmi < ASIAN_THRESHOLDS.obeseII) return 'Obese I';
    return 'Obese II';
  }

  if (bmi < WHO_THRESHOLDS.underweight) return 'Underweight';
  if (bmi <= WHO_THRESHOLDS.normal) return 'Normal';
  if (bmi <= WHO_THRESHOLDS.overweight) return 'Overweight';
  return 'Obese';
};

const determineRisk = (bmi, waistCm, gender) => {
  const waistRisk = waistCm >= WAIST_THRESHOLD[gender] ? 1 : 0;
  const bmiRisk = bmi >= 30 ? 3 : bmi >= 27 ? 2 : bmi >= 23 ? 1 : 0;
  const score = bmiRisk + waistRisk;

  if (score >= 4) return { level: 'Very High', color: 'danger', description: 'Elevated cardiometabolic risk due to high BMI and waist measurement.' };
  if (score >= 3) return { level: 'High', color: 'warning', description: 'Significant risk. Lifestyle changes are strongly recommended.' };
  if (score >= 2) return { level: 'Moderate', color: 'info', description: 'Moderate risk. Follow healthy diet and exercise regularly.' };
  return { level: 'Low', color: 'success', description: 'Low cardiometabolic risk. Maintain balanced habits.' };
};

const buildRecommendation = ({ bmiCategory, riskLevel, age, gender, population }) => {
  const baseTips = [
    'Stay hydrated with 2–3 liters of water daily.',
    'Include lean proteins, vegetables, and whole grains.',
    'Aim for 30 minutes of moderate activity most days.',
    'Sleep at least 7–8 hours every night.',
    'Manage stress with breathing exercises or walks.'
  ];

  const recommendations = [];
  if (bmiCategory.toLowerCase().includes('underweight')) {
    recommendations.push('Add healthy calorie-dense meals: nuts, avocado, and smoothies.');
  }
  if (bmiCategory.toLowerCase().includes('normal')) {
    recommendations.push('Continue balanced eating and regular physical activity.');
  }
  if (bmiCategory.toLowerCase().includes('overweight') || bmiCategory.toLowerCase().includes('obese')) {
    recommendations.push('Reduce sugary drinks, processed snacks, and refined carbohydrates.');
    recommendations.push('Increase daily steps and include strength or cardio sessions.');
  }

  if (riskLevel === 'Very High' || riskLevel === 'High') {
    recommendations.unshift('Consult your healthcare provider for a personalized plan.');
  }

  if (age >= 60) {
    recommendations.push('Choose joint-friendly activities like walking or swimming.');
  }

  return {
    summary: `Your assessment indicates ${bmiCategory} and ${riskLevel} cardiometabolic risk.`,
    tips: [...new Set([...recommendations, ...baseTips])].slice(0, 5)
  };
};

const validateInput = (payload) => {
  const { patientName, age, gender, population, height, heightUnit, weight, weightUnit, waist, waistUnit } = payload;
  if (!patientName || !patientName.trim()) return 'Patient name is required.';
  if (!age || age < 5 || age > 120) return 'Age must be between 5 and 120.';
  if (!['male', 'female', 'other'].includes(gender)) return 'Gender selection is required.';
  if (!['who', 'asian'].includes(population)) return 'Population standard is required.';
  if (!height) return 'Height is required.';
  if (!weight) return 'Weight is required.';
  if (!waist) return 'Waist circumference is required.';
  if (height <= 0) return 'Height must be greater than zero.';
  if (weight <= 0) return 'Weight must be greater than zero.';
  if (waist <= 0) return 'Waist circumference must be greater than zero.';
  return null;
};

exports.calculateBMI = async (req, res, next) => {
  try {
    const {
      patientName,
      age,
      gender,
      population,
      height,
      heightUnit,
      weight,
      weightUnit,
      waist,
      waistUnit
    } = req.body;

    const parsed = {
      patientName,
      age: parseInt(age, 10),
      gender,
      population,
      height: parseValue(height),
      heightUnit,
      weight: parseValue(weight),
      weightUnit,
      waist: parseValue(waist),
      waistUnit
    };

    const validationError = validateInput(parsed);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const heightMeters = convertHeightToMeters(parsed.height, parsed.heightUnit);
    const weightKg = convertWeightToKg(parsed.weight, parsed.weightUnit);
    const waistCm = convertWaistToCm(parsed.waist, parsed.waistUnit);

    if (heightMeters === null || weightKg === null || waistCm === null) {
      return res.status(400).json({ error: 'Unable to convert units. Check your selection.' });
    }

    const bmi = Number((weightKg / (heightMeters * heightMeters)).toFixed(2));
    const bmiCategory = classifyBMI(bmi, parsed.population);
    const risk = determineRisk(bmi, waistCm, parsed.gender);
    const recommendation = buildRecommendation({ bmiCategory, riskLevel: risk.level, age: parsed.age, gender: parsed.gender, population: parsed.population });

    const patientRecord = {
      patientName: parsed.patientName.trim(),
      age: parsed.age,
      gender: parsed.gender,
      population: parsed.population,
      height: parsed.height,
      heightUnit: parsed.heightUnit,
      weight: parsed.weight,
      weightUnit: parsed.weightUnit,
      waist: parsed.waist,
      waistUnit: parsed.waistUnit,
      bmi,
      bmiCategory,
      riskLevel: risk.level,
      riskColor: risk.color,
      riskDescription: risk.description,
      recommendation: recommendation.summary,
      tips: recommendation.tips,
      createdAt: new Date().toISOString()
    };

    const savedRecord = await firebaseService.saveRecord(patientRecord);
    return res.status(201).json({ record: { id: savedRecord.id, ...patientRecord } });
  } catch (error) {
    next(error);
  }
};
