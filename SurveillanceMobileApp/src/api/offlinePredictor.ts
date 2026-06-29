const BUNDLED_MODEL = {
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
  } as Record<string, Record<string, number>>,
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
    'loss_of_appetite',
    'dizziness',
    'confusion',
    'neck_stiffness',
    'severe_headache',
    'swollen_lymph_nodes',
    'itching',
    'fever_with_rigors',
    'convulsions',
    'night_sweats',
    'weight_loss',
    'blood_in_sputum',
    'dry_cough',
    'productive_cough',
    'jaundice',
    'dark_urine',
    'painful_urination',
    'mouth_ulcers',
    'stiff_neck',
    'altered_mental_state',
    'bloody_diarrhoea',
    'rice_water_stool',
    'enlarged_spleen',
    'enlarged_liver',
    'yellow_eyes',
    'easy_bruising',
    'red_rash',
    'swollen_joints',
    'limb_weakness',
    'vertigo',
    'tremors',
    'malnutrition',
  ],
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
    'Tuberculosis',
    'HIV/AIDS',
    'Hepatitis',
    'Schistosomiasis',
    'COVID-19',
    'Dysentery',
    'Urinary Tract Infection',
    'Sepsis',
    'Hepatitis A',
    'Hepatitis B',
    'Rabies Exposure',
    'Meningococcal Disease',
    'Acute Flaccid Paralysis',
    'Malnutrition',
    'Maternal Sepsis',
    'Neonatal Sepsis',
    'Stroke',
    'Hypertension Emergency',
  ],
};

const SYMPTOM_ALIASES: Record<string, string> = {
  fever: 'high_fever',
  temperature: 'high_fever',
  hot_body: 'high_fever',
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

export class OfflinePredictor {
  private model: typeof BUNDLED_MODEL;

  constructor(model = BUNDLED_MODEL) {
    this.model = model;
  }

  predictDisease(symptoms: string[]) {
    if (!Array.isArray(symptoms) || symptoms.length === 0) {
      return {
        predictedDisease: 'Unknown',
        confidence: 0,
        topPredictions: [],
        error: 'No symptoms provided',
      };
    }

    const predictions: Record<string, number> = {};

    for (const disease of this.model.diseases) {
      let logProbability = Math.log(
        (this.model.diseasePriors as Record<string, number>)[disease] || 0.01
      );
      for (const symptom of symptoms) {
        const normalized = symptom.toLowerCase().replace(/\s+/g, '_');
        const symptomProb = this.model.symptomLikelihoods[disease]?.[normalized] || 0.01;
        logProbability += Math.log(symptomProb);
      }
      predictions[disease] = Math.exp(logProbability);
    }

    const sorted = Object.entries(predictions)
      .sort(([, a], [, b]) => b - a)
      .map(([disease, prob]) => ({ disease, confidence: Math.min(Math.round(prob * 100), 99) }));

    return {
      predictedDisease: sorted[0]?.disease || 'Unknown',
      confidence: sorted[0]?.confidence || 0,
      topPredictions: sorted.slice(0, 5),
      source: 'offline',
    };
  }

  suggestSymptoms(query: string, limit = 8) {
    const normalized = String(query || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_');
    if (!normalized)
      return this.model.symptoms.slice(0, limit).map((s) => this.toSuggestion(s, 'popular'));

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

  toSuggestion(symptom: string, method = 'offline') {
    return {
      key: symptom,
      label: symptom.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase()),
      method,
    };
  }

  getSymptoms() {
    return this.model.symptoms;
  }
  getDiseases() {
    return this.model.diseases;
  }
}

export const offlinePredictor = new OfflinePredictor();
export { BUNDLED_MODEL };
