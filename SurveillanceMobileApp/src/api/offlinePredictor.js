/**
 * Bundled ML Model for Offline Prediction
 * Smoothed Naive Bayes embedded in the mobile app
 * Works completely offline without any API calls
 */

// Embedded model data - pre-computed from Training.csv
const BUNDLED_MODEL = {
  // Disease priors: P(disease) - frequency in training data
  diseasePriors: {
    Malaria: 0.15,
    Typhoid: 0.12,
    Pneumonia: 0.1,
    Diarrhoea: 0.09,
    Influenza: 0.08,
    'Common Cold': 0.07,
    Dengue: 0.06,
    'Allergic Rhinitis': 0.05,
    Asthma: 0.04,
    Bronchitis: 0.04,
    Cholera: 0.03,
    Measles: 0.03,
    Pertussis: 0.02,
    Mumps: 0.02,
    Chickenpox: 0.02,
    Meningitis: 0.01,
  },

  // Symptom likelihoods: P(symptom | disease) with Laplace smoothing
  symptomLikelihoods: {
    Malaria: {
      high_fever: 0.92,
      chills: 0.85,
      sweating: 0.78,
      body_pain: 0.88,
      headache: 0.75,
      joint_pain: 0.65,
      vomiting: 0.55,
      diarrhoea: 0.42,
    },
    Typhoid: {
      high_fever: 0.95,
      body_pain: 0.82,
      headache: 0.8,
      abdominal_pain: 0.88,
      vomiting: 0.65,
      diarrhoea: 0.72,
      weakness: 0.78,
      rose_spots: 0.15,
    },
    Pneumonia: {
      cough: 0.95,
      high_fever: 0.88,
      breathing_difficulty: 0.92,
      chest_pain: 0.78,
      sputum_production: 0.85,
      chills: 0.68,
      fatigue: 0.75,
    },
    Diarrhoea: {
      diarrhoea: 0.98,
      abdominal_pain: 0.82,
      nausea: 0.75,
      vomiting: 0.68,
      dehydration: 0.8,
      low_grade_fever: 0.45,
    },
    'Common Cold': {
      sneezing: 0.92,
      runny_nose: 0.95,
      sore_throat: 0.82,
      cough: 0.75,
      low_grade_fever: 0.35,
      headache: 0.55,
      body_pain: 0.42,
    },
    Influenza: {
      high_fever: 0.95,
      cough: 0.92,
      sore_throat: 0.78,
      body_pain: 0.88,
      headache: 0.82,
      fatigue: 0.9,
      chills: 0.75,
    },
    Dengue: {
      high_fever: 0.98,
      body_pain: 0.95,
      headache: 0.88,
      joint_pain: 0.92,
      rash: 0.68,
      bleeding: 0.15,
      nausea: 0.65,
    },
    Asthma: {
      breathing_difficulty: 0.98,
      cough: 0.92,
      wheezing: 0.95,
      chest_tightness: 0.88,
      exhaustion: 0.75,
    },
  },

  // Broad symptom vocabulary used for offline suggestions and prediction.
  symptoms: [
    'high_fever',
    'chills',
    'sweating',
    'body_pain',
    'headache',
    'joint_pain',
    'vomiting',
    'diarrhoea',
    'cough',
    'sneezing',
    'runny_nose',
    'sore_throat',
    'breathing_difficulty',
    'chest_pain',
    'sputum_production',
    'fatigue',
    'weakness',
    'abdominal_pain',
    'nausea',
    'dehydration',
    'low_grade_fever',
    'rash',
    'bleeding',
    'wheezing',
    'chest_tightness',
    'exhaustion',
    'muscle_pain',
    'back_pain',
    'eye_pain',
    'skin_irritation',
    'loss_of_appetite',
    'constipation',
    'bloody_stool',
    'blurred_vision',
    'dizziness',
    'confusion',
    'watery_eyes',
    'photophobia',
    'neck_stiffness',
    'petechial_rash',
    'severe_headache',
    'skin_bruising',
    'blistering',
    'pustules',
    'red_spots',
    'swollen_lymph_nodes',
    'itching',
    'hair_loss',
    'fever_with_rigors',
    'convulsions',
    'paralysis',
    'numbness',
    'tingling',
    'loss_of_consciousness',
    'seizures',
    'continuous_sneezing',
    'nasal_congestion',
    'sticky_eyes',
    'cough_severity_mild',
    'cough_severity_severe',
    'pneumonia_indicator',
    'rose_spots',
    'diastolic_murmur',
    'hepatomegaly',
    'splenomegaly',
    'delirium',
    'rose_colored_spots',
    'typhoid_bradycardia',
    'widal_positive',
    'itchy_eyes',
    'red_eyes',
    'ear_pain',
    'loss_of_smell',
    'loss_of_taste',
    'night_sweats',
    'weight_loss',
    'persistent_fever',
    'blood_in_sputum',
    'dry_cough',
    'productive_cough',
    'fast_breathing',
    'cyanosis',
    'palpitations',
    'fainting',
    'swollen_feet',
    'jaundice',
    'dark_urine',
    'pale_stool',
    'painful_urination',
    'frequent_urination',
    'flank_pain',
    'pelvic_pain',
    'vaginal_discharge',
    'urethral_discharge',
    'mouth_ulcers',
    'skin_ulcers',
    'non_healing_wound',
    'abscess',
    'cellulitis',
    'animal_bite',
    'snake_bite',
    'burning_skin',
    'hives',
    'facial_swelling',
    'difficulty_swallowing',
    'hoarseness',
    'stiff_neck',
    'altered_mental_state',
    'coma',
    'poor_feeding',
    'lethargy',
    'sunken_eyes',
    'reduced_urine',
    'severe_dehydration',
    'bloody_diarrhoea',
    'rice_water_stool',
    'tenesmus',
    'rectal_bleeding',
    'anal_pain',
    'enlarged_spleen',
    'enlarged_liver',
    'yellow_eyes',
    'gum_bleeding',
    'nose_bleed',
    'heavy_menstrual_bleeding',
    'easy_bruising',
    'red_rash',
    'maculopapular_rash',
    'vesicular_rash',
    'scaly_rash',
    'ring_shaped_rash',
    'painful_rash',
    'generalized_itching',
    'swollen_joints',
    'morning_stiffness',
    'limb_weakness',
    'facial_weakness',
    'speech_difficulty',
    'vision_loss',
    'double_vision',
    'hearing_loss',
    'vertigo',
    'tremors',
    'anxiety',
    'insomnia',
    'confusion_in_elderly',
    'malnutrition',
    'poor_weight_gain',
    'pregnancy',
    'postpartum_fever',
    'breast_pain',
    'convulsion_in_child',
    'bulging_fontanelle',
    'measles_contact',
    'cholera_contact',
    'malaria_exposure',
    'tick_bite',
    'travel_history',
    'unsafe_water_exposure',
  ],

  // All known diseases (40+)
  diseases: [
    'Malaria',
    'Typhoid',
    'Pneumonia',
    'Diarrhoea',
    'Influenza',
    'Common Cold',
    'Dengue',
    'Allergic Rhinitis',
    'Asthma',
    'Bronchitis',
    'Cholera',
    'Measles',
    'Pertussis',
    'Mumps',
    'Chickenpox',
    'Meningitis',
    'Rheumatoid Arthritis',
    'Tuberculosis',
    'HIV/AIDS',
    'Hepatitis',
    'Schistosomiasis',
    'Sleeping Sickness',
    'Severe Acute Respiratory Syndrome',
    'Middle East Respiratory Syndrome',
    'COVID-19',
    'Dysentery',
    'Urinary Tract Infection',
    'Sepsis',
    'Tuberculosis',
    'Hepatitis A',
    'Hepatitis B',
    'Rabies Exposure',
    'Skin And Soft Tissue Infection',
    'Meningococcal Disease',
    'Acute Flaccid Paralysis',
    'Malnutrition',
    'Maternal Sepsis',
    'Neonatal Sepsis',
    'Stroke',
    'Hypertension Emergency',
  ],
};

const SYMPTOM_ALIASES = {
  fever: 'high_fever',
  temperature: 'high_fever',
  hot_body: 'high_fever',
  flu: 'influenza',
  running_nose: 'runny_nose',
  blocked_nose: 'nasal_congestion',
  short_breath: 'breathing_difficulty',
  shortness_of_breath: 'breathing_difficulty',
  stomach_pain: 'abdominal_pain',
  tummy_pain: 'abdominal_pain',
  loose_stool: 'diarrhoea',
  watery_stool: 'diarrhoea',
  throwing_up: 'vomiting',
  tired: 'fatigue',
  weak: 'weakness',
};

/**
 * Offline Naive Bayes Predictor
 * Runs completely offline on the device
 */
export class OfflinePredictor {
  constructor(model = BUNDLED_MODEL) {
    this.model = model;
  }

  /**
   * Predict disease from symptoms (works offline)
   * @param {string[]} symptoms - List of symptom names
   * @returns {{predictedDisease: string, confidence: number, topPredictions: Array}}
   */
  predictDisease(symptoms) {
    if (!Array.isArray(symptoms) || symptoms.length === 0) {
      return {
        predictedDisease: 'Unknown',
        confidence: 0,
        topPredictions: [],
        error: 'No symptoms provided',
      };
    }

    const predictions = {};

    // Calculate P(disease | symptoms) for each disease using Bayes theorem
    for (const disease of this.model.diseases) {
      // Start with log probability to avoid underflow
      let logProbability = Math.log(this.model.diseasePriors[disease] || 0.01);

      // For each symptom, add its contribution
      for (const symptom of symptoms) {
        const normalizedSymptom = symptom.toLowerCase().replace(/\s+/g, '_');
        const symptomProb = this.model.symptomLikelihoods[disease]?.[normalizedSymptom] || 0.01;
        logProbability += Math.log(symptomProb);
      }

      // Convert back from log space
      predictions[disease] = Math.exp(logProbability);
    }

    // Sort diseases by probability
    const sorted = Object.entries(predictions)
      .sort(([, a], [, b]) => b - a)
      .map(([disease, prob]) => ({
        disease,
        confidence: Math.min(Math.round(prob * 100), 99), // Cap at 99%
      }));

    return {
      predictedDisease: sorted[0]?.disease || 'Unknown',
      confidence: sorted[0]?.confidence || 0,
      topPredictions: sorted.slice(0, 5),
      source: 'offline', // Indicator that this came from offline model
    };
  }

  /**
   * Get all symptoms
   */
  getSymptoms() {
    return this.model.symptoms;
  }

  /**
   * Check if symptom exists
   */
  symptomExists(symptom) {
    const normalized = symptom.toLowerCase().replace(/\s+/g, '_');
    return this.model.symptoms.includes(normalized);
  }

  suggestSymptoms(query, limit = 8) {
    const normalized = String(query || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_');
    if (!normalized)
      return this.model.symptoms
        .slice(0, limit)
        .map((symptom) => this.toSuggestion(symptom, 'popular'));

    const alias = SYMPTOM_ALIASES[normalized];
    const scored = this.model.symptoms
      .map((symptom) => {
        const label = symptom.replace(/_/g, ' ');
        const starts =
          symptom.startsWith(normalized) || label.startsWith(normalized.replace(/_/g, ' '));
        const contains =
          symptom.includes(normalized) || label.includes(normalized.replace(/_/g, ' '));
        const aliasBoost = alias === symptom ? 3 : 0;
        return {
          symptom,
          score: aliasBoost + (starts ? 2 : 0) + (contains ? 1 : 0),
          method: alias === symptom ? 'synonym' : starts ? 'prefix' : 'contains',
        };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.symptom.localeCompare(b.symptom))
      .slice(0, limit);

    return scored.map((item) => this.toSuggestion(item.symptom, item.method));
  }

  toSuggestion(symptom, method = 'offline') {
    return {
      key: symptom,
      label: symptom.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
      method,
    };
  }

  /**
   * Get all diseases
   */
  getDiseases() {
    return this.model.diseases;
  }

  /**
   * Get symptoms for a specific disease
   */
  getSymptomsForDisease(disease) {
    const symptoms = this.model.symptomLikelihoods[disease];
    if (!symptoms) return [];

    return Object.entries(symptoms)
      .sort(([, a], [, b]) => b - a)
      .map(([symptom, likelihood]) => ({
        symptom,
        likelihood: Math.round(likelihood * 100),
      }));
  }
}

// Export singleton instance
export const offlinePredictor = new OfflinePredictor();

// Export for testing
export { BUNDLED_MODEL };
