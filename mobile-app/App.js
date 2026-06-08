import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator, 
  Dimensions,
  Platform 
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

// 131 raw symptoms in the dataset
const RAW_SYMPTOMS = [
  "itching", "skin_rash", "nodal_skin_eruptions", "continuous_sneezing", "shivering", "chills", "joint_pain", 
  "stomach_pain", "acidity", "ulcers_on_tongue", "muscle_wasting", "vomiting", "burning_micturition", 
  "spotting_ urination", "fatigue", "weight_gain", "anxiety", "cold_hands_and_feets", "mood_swings", 
  "weight_loss", "restlessness", "lethargy", "patches_in_throat", "irregular_sugar_level", "cough", 
  "high_fever", "sunken_eyes", "breathlessness", "sweating", "dehydration", "indigestion", "headache", 
  "yellowish_skin", "dark_urine", "nausea", "loss_of_appetite", "pain_behind_the_eyes", "back_pain", 
  "constipation", "abdominal_pain", "diarrhoea", "mild_fever", "yellow_urine", "yellowing_of_eyes", 
  "acute_liver_failure", "fluid_overload", "swelling_of_stomach", "swelled_lymph_nodes", "malaise", 
  "blurred_and_distorted_vision", "phlegm", "throat_irritation", "redness_of_eyes", "sinus_pressure", 
  "runny_nose", "congestion", "chest_pain", "weakness_in_limbs", "fast_heart_rate", "pain_during_bowel_movements", 
  "pain_in_anal_region", "bloody_stool", "irritation_in_anus", "neck_pain", "dizziness", "cramps", 
  "bruising", "obesity", "swollen_legs", "swollen_blood_vessels", "puffy_face_and_eyes", "enlarged_thyroid", 
  "brittle_nails", "swollen_extremeties", "excessive_hunger", "extra_marital_contacts", "drying_and_tingling_lips", 
  "slurred_speech", "knee_pain", "hip_joint_pain", "muscle_weakness", "stiff_neck", "swelling_joints", 
  "movement_stiffness", "spinning_movements", "loss_of_balance", "unsteadiness", "weakness_of_one_body_side", 
  "loss_of_smell", "bladder_discomfort", "foul_smell_of urine", "continuous_feel_of_urine", "passage_of_gases", 
  "internal_itching", "toxic_look_(typhos)", "depression", "irritability", "muscle_pain", "altered_sensorium", 
  "red_spots_over_body", "belly_pain", "abnormal_menstruation", "dischromic _patches", "watering_from_eyes", 
  "increased_appetite", "polyuria", "family_history", "mucoid_sputum", "rusty_sputum", "lack_of_concentration", 
  "visual_disturbances", "receiving_blood_transfusion", "receiving_unsterile_injections", "coma", 
  "stomach_bleeding", "distention_of_abdomen", "history_of_alcohol_consumption", "blood_in_sputum", 
  "prominent_veins_on_calf", "palpitations", "painful_walking", "pus_filled_pimples", "blackheads", 
  "scurring", "skin_peeling", "silver_like_dusting", "small_dents_in_nails", "inflammatory_nails", 
  "blister", "red_sore_around_nose", "yellow_crust_ooze"
];

// Helper to format symptom strings into readable labels
const formatSymptomLabel = (id) => {
  return id
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());
};

// Village GPS catalog for simulated coordinates
const VILLAGES = [
  { name: 'Chitindiva Village', latitude: -16.25, longitude: 29.85 },
  { name: 'Kazangarare Village', latitude: -16.15, longitude: 29.90 },
  { name: 'Kebvunde Village', latitude: -16.30, longitude: 29.70 },
  { name: 'Mwami Village', latitude: -16.40, longitude: 29.60 },
  { name: 'Magunje Village', latitude: -16.53, longitude: 29.47 },
  { name: 'Chidamoyo Village', latitude: -16.50, longitude: 29.35 },
  { name: 'Karoi Town Center', latitude: -16.82, longitude: 29.69 }
];

const BACKEND_URL = 'http://localhost:3000';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedVillage, setSelectedVillage] = useState(VILLAGES[0]);
  const [showVillageDropdown, setShowVillageDropdown] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Symptom Checker State
  const [currentSymptomInput, setCurrentSymptomInput] = useState('');
  const [unrecognizedWarning, setUnrecognizedWarning] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [predictionResult, setPredictionResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Facilities Directory State
  const [facilities, setFacilities] = useState([]);
  const [facilitiesLoading, setFacilitiesLoading] = useState(false);

  // Surveillance Trends State
  const [trends, setTrends] = useState(null);
  const [trendsLoading, setTrendsLoading] = useState(false);
  const [chwPasscode, setChwPasscode] = useState('');
  const [isChwAuthorized, setIsChwAuthorized] = useState(false);
  const [authError, setAuthError] = useState('');

  // Fetch facilities when village changes
  useEffect(() => {
    fetchFacilities();
    if (predictionResult) {
      // Refresh prediction to recalculate distances
      handleCheckSymptoms(true);
    }
  }, [selectedVillage]);

  // Load trends if CHW is authorized and on surveillance tab
  useEffect(() => {
    if (activeTab === 'surveillance' && isChwAuthorized) {
      fetchTrends();
    }
  }, [activeTab, isChwAuthorized]);

  const fetchFacilities = async () => {
    setFacilitiesLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/facilities?lat=${selectedVillage.latitude}&lon=${selectedVillage.longitude}`);
      const data = await response.json();
      setFacilities(data);
    } catch (err) {
      console.error('Failed to fetch facilities:', err);
    } finally {
      setFacilitiesLoading(false);
    }
  };

  const fetchTrends = async () => {
    setTrendsLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/trends`);
      const data = await response.json();
      setTrends(data);
    } catch (err) {
      console.error('Failed to fetch trends:', err);
    } finally {
      setTrendsLoading(false);
    }
  };

  const handleCheckSymptoms = async (skipLoading = false) => {
    if (selectedSymptoms.length === 0) return;
    if (!skipLoading) setLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch(`${BACKEND_URL}/api/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptoms: selectedSymptoms,
          userLocation: {
            latitude: selectedVillage.latitude,
            longitude: selectedVillage.longitude
          }
        })
      });
      const data = await response.json();
      if (response.ok) {
        setPredictionResult(data);
        // Navigate down to see results on checker tab
      } else {
        setErrorMsg(data.error || 'Failed to analyze symptoms.');
      }
    } catch (err) {
      setErrorMsg('Cannot reach Server. Please ensure Node.js server (port 3000) and Java service (port 5000) are running.');
    } finally {
      if (!skipLoading) setLoading(false);
    }
  };

  const handleChwLogin = () => {
    if (chwPasscode === '2026') {
      setIsChwAuthorized(true);
      setAuthError('');
      fetchTrends();
    } else {
      setAuthError('Incorrect passcode. Use 2026 for demonstration.');
    }
  };

  const clearSymptoms = () => {
    setSelectedSymptoms([]);
    setPredictionResult(null);
    setErrorMsg('');
  };

  const handleAddFreeTextSymptom = () => {
    if (!currentSymptomInput.trim()) return;
    
    // Fuzzy matching logic
    // 1. Lowercase and replace spaces with underscores
    const normalizedInput = currentSymptomInput.trim().toLowerCase().replace(/\s+/g, '_');
    const inputWithoutUnderscores = normalizedInput.replace(/_/g, '');
    
    // 2. Exact match check
    let matchedSymptom = RAW_SYMPTOMS.find(sym => sym === normalizedInput);
    
    // 3. Substring match check
    if (!matchedSymptom) {
      matchedSymptom = RAW_SYMPTOMS.find(sym => {
        const symClean = sym.replace(/_/g, '');
        return symClean.includes(inputWithoutUnderscores) || inputWithoutUnderscores.includes(symClean);
      });
    }

    if (matchedSymptom) {
      if (!selectedSymptoms.includes(matchedSymptom)) {
        setSelectedSymptoms([...selectedSymptoms, matchedSymptom]);
      }
      setCurrentSymptomInput('');
      setUnrecognizedWarning('');
    } else {
      setUnrecognizedWarning(`Symptom '${currentSymptomInput}' not recognized. Our AI focuses on 41 common diseases.`);
      // Keep input so user can modify it, but show warning
      setTimeout(() => setUnrecognizedWarning(''), 5000);
    }
  };

  return (
    <View style={styles.webWrapper}>
      <View style={styles.mobileContainer}>
        {/* Sidebar Overlay */}
        {isSidebarOpen && (
          <View style={styles.sidebarOverlay}>
            <TouchableOpacity 
              style={styles.sidebarCloseArea} 
              activeOpacity={1}
              onPress={() => setIsSidebarOpen(false)} 
            />
            <View style={styles.sidebarPanel}>
              <View style={styles.sidebarHeader}>
                <Text style={styles.sidebarHeaderTitle}>Main Menu</Text>
                <TouchableOpacity onPress={() => setIsSidebarOpen(false)}>
                  <Text style={styles.sidebarCloseBtn}>✖</Text>
                </TouchableOpacity>
              </View>
              
              <ScrollView>
                <TouchableOpacity style={styles.sidebarItem} onPress={() => setIsSidebarOpen(false)}>
                  <Text style={styles.sidebarItemIcon}>👤</Text>
                  <Text style={styles.sidebarItemText}>My Health Profile</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.sidebarItem} onPress={() => setIsSidebarOpen(false)}>
                  <Text style={styles.sidebarItemIcon}>📞</Text>
                  <Text style={styles.sidebarItemText}>Emergency Contacts</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.sidebarItem} onPress={() => setIsSidebarOpen(false)}>
                  <Text style={styles.sidebarItemIcon}>🌐</Text>
                  <Text style={styles.sidebarItemText}>Language (English/Shona)</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.sidebarItem} onPress={() => setIsSidebarOpen(false)}>
                  <Text style={styles.sidebarItemIcon}>ℹ️</Text>
                  <Text style={styles.sidebarItemText}>About Rural Health AI</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.sidebarItem} onPress={() => setIsSidebarOpen(false)}>
                  <Text style={styles.sidebarItemIcon}>⚙️</Text>
                  <Text style={styles.sidebarItemText}>Settings</Text>
                </TouchableOpacity>
                
                {isChwAuthorized && (
                  <TouchableOpacity style={styles.sidebarItem} onPress={() => {
                    setIsChwAuthorized(false);
                    setChwPasscode('');
                    setIsSidebarOpen(false);
                  }}>
                    <Text style={styles.sidebarItemIcon}>🔒</Text>
                    <Text style={styles.sidebarItemText}>Logout CHW</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          </View>
        )}

        {/* App Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <TouchableOpacity style={styles.hamburgerBtn} onPress={() => setIsSidebarOpen(true)}>
              <Text style={styles.hamburgerText}>☰</Text>
            </TouchableOpacity>
            <View>
              <Text style={styles.logoTitle}>Rural Health AI</Text>
              <Text style={styles.logoSubtitle}>Hurungwe Health Services</Text>
            </View>
          </View>
          
          {/* Location Selector */}
          <TouchableOpacity 
            style={styles.locationSelector}
            onPress={() => setShowVillageDropdown(!showVillageDropdown)}
          >
            <Text style={styles.locationLabel}>Active Village</Text>
            <Text style={styles.locationValue}>📍 {selectedVillage.name.split(' ')[0]}</Text>
          </TouchableOpacity>
        </View>

        {/* Village Dropdown Selection */}
        {showVillageDropdown && (
          <View style={styles.dropdown}>
            {VILLAGES.map((v, i) => (
              <TouchableOpacity 
                key={i} 
                style={[styles.dropdownItem, selectedVillage.name === v.name && styles.dropdownItemActive]}
                onPress={() => {
                  setSelectedVillage(v);
                  setShowVillageDropdown(false);
                }}
              >
                <Text style={[styles.dropdownText, selectedVillage.name === v.name && styles.dropdownTextActive]}>
                  {v.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Main Body */}
        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
          
          {/* 1. HOME TAB */}
          {activeTab === 'home' && (
            <View>
              {/* Trust Card */}
              <View style={styles.cardGradient}>
                <Text style={styles.cardGradientTitle}>Early Detection Saves Lives</Text>
                <Text style={styles.cardGradientText}>
                  Get immediate machine learning projections of potential diseases, severity tags, and navigation routes to clinics in Hurungwe District.
                </Text>
                <TouchableOpacity 
                  style={styles.cardGradientButton}
                  onPress={() => setActiveTab('checker')}
                >
                  <Text style={styles.cardGradientButtonText}>Check Symptoms Now</Text>
                </TouchableOpacity>
              </View>

              {/* Rain Warning Notification */}
              <View style={styles.alertBanner}>
                <Text style={styles.alertEmoji}>⚠️</Text>
                <View style={styles.alertTextContainer}>
                  <Text style={styles.alertTitle}>Rainy Season Malaria Warning</Text>
                  <Text style={styles.alertText}>
                    Increased case counts reported near Kazangarare and Kebvunde. Sleep under treated nets. Report immediate fevers to local health clinics.
                  </Text>
                </View>
              </View>

              {/* Nearby Clinic Quick Card */}
              <Text style={styles.sectionTitle}>Nearest Primary Care Clinic</Text>
              {facilitiesLoading ? (
                <ActivityIndicator size="small" color="#0f766e" />
              ) : facilities.length > 0 ? (
                <View style={styles.facilityQuickCard}>
                  <View style={styles.quickCardRow}>
                    <Text style={styles.quickCardName}>{facilities[0].name}</Text>
                    <Text style={styles.quickCardDistance}>{facilities[0].distance} km away</Text>
                  </View>
                  <Text style={styles.quickCardType}>{facilities[0].type}</Text>
                  <Text style={styles.quickCardHours}>⏰ {facilities[0].hours}</Text>
                  <TouchableOpacity 
                    style={styles.quickCardLink}
                    onPress={() => setActiveTab('facilities')}
                  >
                    <Text style={styles.quickCardLinkText}>View Clinic Services & Directions →</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* Disclaimer */}
              <View style={styles.disclaimerBox}>
                <Text style={styles.disclaimerTitle}>Medical Information Disclaimer</Text>
                <Text style={styles.disclaimerText}>
                  Rural Health AI is an information-only diagnostic screening tool powered by Machine Learning. It does not replace professional medical diagnosis, treatment, or clinical decisions.
                </Text>
              </View>
            </View>
          )}

          {/* 2. SYMPTOM CHECKER TAB */}
          {activeTab === 'checker' && (
            <View>
              <Text style={styles.tabHeaderTitle}>Symptom Predictor</Text>
              <Text style={styles.tabHeaderDesc}>
                Select the symptoms you are currently experiencing to analyze potential conditions.
              </Text>

              {/* Selected Symptoms tags */}
              <View style={styles.selectedBox}>
                <Text style={styles.selectedBoxLabel}>My Selected Symptoms ({selectedSymptoms.length})</Text>
                {selectedSymptoms.length === 0 ? (
                  <Text style={styles.emptySelectedText}>No symptoms selected. Choose from the list below.</Text>
                ) : (
                  <View style={styles.symptomTagsContainer}>
                    {selectedSymptoms.map((sym, index) => (
                      <TouchableOpacity 
                        key={index} 
                        style={styles.symptomTagActive}
                        onPress={() => setSelectedSymptoms(selectedSymptoms.filter(item => item !== sym))}
                      >
                        <Text style={styles.symptomTagActiveText}>{formatSymptomLabel(sym)}  ✖</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {selectedSymptoms.length > 0 && (
                  <TouchableOpacity style={styles.clearLink} onPress={clearSymptoms}>
                    <Text style={styles.clearLinkText}>Clear All</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Free-text Symptom Entry */}
              <View style={styles.freeTextContainer}>
                <TextInput 
                  style={styles.freeTextInput}
                  placeholder="Type symptom (e.g. headache, fever)..."
                  value={currentSymptomInput}
                  onChangeText={setCurrentSymptomInput}
                  onSubmitEditing={handleAddFreeTextSymptom}
                />
                <TouchableOpacity style={styles.addFreeTextBtn} onPress={handleAddFreeTextSymptom}>
                  <Text style={styles.addFreeTextBtnText}>Add</Text>
                </TouchableOpacity>
              </View>

              {unrecognizedWarning !== '' && (
                <View style={styles.warningBox}>
                  <Text style={styles.warningText}>⚠️ {unrecognizedWarning}</Text>
                </View>
              )}

              {/* Submit Prediction */}
              <TouchableOpacity 
                style={[styles.submitButton, selectedSymptoms.length === 0 && styles.submitButtonDisabled]}
                onPress={() => handleCheckSymptoms(false)}
                disabled={selectedSymptoms.length === 0 || loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.submitButtonText}>Predict Possible Disease</Text>
                )}
              </TouchableOpacity>

              {errorMsg !== '' && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              {/* RESULTS PANEL */}
              {predictionResult && (
                <View style={styles.resultsCard}>
                  <Text style={styles.resultsHeader}>Provisional AI Analysis</Text>
                  
                  {/* Disease & Confidence */}
                  <View style={styles.resultRow}>
                    <Text style={styles.diseaseNameText}>{predictionResult.disease}</Text>
                    <View style={styles.confidenceBadge}>
                      <Text style={styles.confidenceText}>{predictionResult.confidence}% match</Text>
                    </View>
                  </View>

                  {/* Severity Badge */}
                  <View style={styles.metaRow}>
                    <View style={[
                      styles.severityBadge, 
                      predictionResult.metadata.severity === 'High' && styles.severityHigh,
                      predictionResult.metadata.severity === 'Medium' && styles.severityMedium,
                      predictionResult.metadata.severity === 'Low' && styles.severityLow
                    ]}>
                      <Text style={styles.severityBadgeText}>{predictionResult.metadata.severity} Severity</Text>
                    </View>
                    <Text style={styles.longevityText}>⏱ Duration: {predictionResult.metadata.longevity}</Text>
                  </View>

                  {/* High Severity Emergency Flasher */}
                  {predictionResult.metadata.severity === 'High' && (
                    <View style={styles.emergencyFlash}>
                      <Text style={styles.emergencyFlashTitle}>🚨 URGENT HEALTH NOTICE</Text>
                      <Text style={styles.emergencyFlashText}>
                        This condition requires prompt evaluation. Please travel immediately to your nearest referral facility (listed below).
                      </Text>
                    </View>
                  )}

                  {/* Medications */}
                  <Text style={styles.resultsSectionTitle}>Suggested First-Aid / Medications</Text>
                  <View style={styles.medsBox}>
                    {predictionResult.metadata.medications.map((med, i) => (
                      <Text key={i} style={styles.medText}>• {med}</Text>
                    ))}
                    <Text style={styles.medsDisclaimer}>
                      *Always consult a nurse or pharmacist before administrating medicines.
                    </Text>
                  </View>

                  {/* Advice */}
                  <Text style={styles.resultsSectionTitle}>Self-Care & Advice</Text>
                  <View style={styles.adviceBox}>
                    {predictionResult.metadata.advice.map((adv, i) => (
                      <Text key={i} style={styles.advText}>✓ {adv}</Text>
                    ))}
                  </View>

                  {/* Closest Referrals */}
                  <Text style={styles.resultsSectionTitle}>Nearest Healthcare Referrals</Text>
                  <Text style={styles.referralIntro}>Proximity ordered relative to {selectedVillage.name}:</Text>
                  {predictionResult.nearbyFacilities.slice(0, 2).map((fac, i) => (
                    <View key={i} style={styles.referralItem}>
                      <View style={styles.referralHeader}>
                        <Text style={styles.referralName}>{fac.name}</Text>
                        <Text style={styles.referralDistance}>{fac.distance} km</Text>
                      </View>
                      <Text style={styles.referralType}>{fac.type}</Text>
                      <Text style={styles.referralServices}>Services: {fac.services.slice(0,3).join(', ')}</Text>
                      <Text style={styles.referralContact}>📞 {fac.contact} | ⏰ {fac.hours}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* 3. CLINICS MAP & DIRECTORY TAB */}
          {activeTab === 'facilities' && (
            <View>
              <Text style={styles.tabHeaderTitle}>Hurungwe Facilities Directory</Text>
              <Text style={styles.tabHeaderDesc}>
                Healthcare facilities mapped by distance relative to {selectedVillage.name}.
              </Text>

              {/* Stylized SVG Simulated Map */}
              <View style={styles.mapContainer}>
                <Text style={styles.mapTitle}>District Proximity Grid Map</Text>
                
                {/* SVG Visual Map */}
                <View style={styles.mapCanvas}>
                  {/* Grid Lines */}
                  <View style={[styles.mapGridLine, { top: '33%' }]} />
                  <View style={[styles.mapGridLine, { top: '66%' }]} />
                  <View style={[styles.mapGridLine, { left: '33%', width: 1, height: '100%' }]} />
                  <View style={[styles.mapGridLine, { left: '66%', width: 1, height: '100%' }]} />

                  {/* Plot user village */}
                  <View style={[styles.mapPin, { 
                    top: '40%', 
                    left: '50%', 
                    backgroundColor: '#14b8a6',
                    borderColor: '#ffffff',
                    borderWidth: 2,
                    zIndex: 10
                  }]}>
                    <Text style={styles.mapPinLabel}>📍 Me</Text>
                  </View>

                  {/* Plot clinics */}
                  {facilities.map((fac, idx) => {
                    // Normalize lat/lon to map percentage
                    // Hurungwe Latitude ranges from -16.15 to -16.82
                    // Longitude ranges from 29.35 to 29.90
                    const latRange = -16.82 - (-16.15);
                    const lonRange = 29.90 - 29.35;
                    const topPct = `${((fac.latitude - (-16.15)) / latRange) * 80 + 10}%`;
                    const leftPct = `${((fac.longitude - 29.35) / lonRange) * 80 + 10}%`;

                    return (
                      <View key={idx} style={[styles.mapPin, { top: topPct, left: leftPct }]}>
                        <Text style={styles.mapPinLabel}>🏥 {fac.name.split(' ')[0]}</Text>
                      </View>
                    );
                  })}
                </View>
                <Text style={styles.mapLegend}>Interactive Node Layout showing geographical placements</Text>
              </View>

              {/* Facilities List */}
              {facilitiesLoading ? (
                <ActivityIndicator size="large" color="#0f766e" style={{ marginVertical: 20 }} />
              ) : (
                <View style={styles.facilitiesList}>
                  {facilities.map((fac, idx) => (
                    <View key={idx} style={styles.facilityListItem}>
                      <View style={styles.facilityItemRow}>
                        <Text style={styles.facilityItemName}>{fac.name}</Text>
                        <Text style={styles.facilityItemDist}>{fac.distance} km</Text>
                      </View>
                      <Text style={styles.facilityItemType}>{fac.type}</Text>
                      <Text style={styles.facilityItemHours}>⏰ {fac.hours}</Text>
                      <Text style={styles.facilityItemContact}>📞 {fac.contact}</Text>
                      
                      <View style={styles.servicesContainer}>
                        {fac.services.map((serv, sIdx) => (
                          <View key={sIdx} style={styles.serviceBadge}>
                            <Text style={styles.serviceBadgeText}>{serv}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* 4. CHW SURVEILLANCE TAB */}
          {activeTab === 'surveillance' && (
            <View>
              <Text style={styles.tabHeaderTitle}>CHW Disease Surveillance</Text>
              <Text style={styles.tabHeaderDesc}>
                Anonymous district epidemiological data for early outbreak detection.
              </Text>

              {/* Login for Health Workers */}
              {!isChwAuthorized ? (
                <View style={styles.authCard}>
                  <Text style={styles.authTitle}>Health Worker Authentication</Text>
                  <Text style={styles.authDesc}>
                    Access restricted to Community Health Workers and District Epidemic Surveillance teams.
                  </Text>
                  <TextInput 
                    style={styles.authInput}
                    placeholder="Enter CHW Access Passcode (2026)"
                    value={chwPasscode}
                    onChangeText={setChwPasscode}
                    keyboardType="numeric"
                    secureTextEntry={true}
                  />
                  {authError !== '' && <Text style={styles.authError}>{authError}</Text>}
                  <TouchableOpacity style={styles.authButton} onPress={handleChwLogin}>
                    <Text style={styles.authButtonText}>Authorize Access</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                // Authorized Dashboard
                <View>
                  <View style={styles.chwHeaderRow}>
                    <Text style={styles.chwAuthorizedLabel}>🟢 Authorized Session</Text>
                    <TouchableOpacity 
                      onPress={() => {
                        setIsChwAuthorized(false);
                        setChwPasscode('');
                      }}
                    >
                      <Text style={styles.logoutText}>Lock Dashboard</Text>
                    </TouchableOpacity>
                  </View>

                  {trendsLoading || !trends ? (
                    <ActivityIndicator size="large" color="#0f766e" style={{ marginVertical: 30 }} />
                  ) : (
                    <View>
                      {/* Outbreak Alerts Panel */}
                      {trends.summary.outbreakAlerts.length > 0 ? (
                        <View style={styles.outbreakAlertsContainer}>
                          <Text style={styles.outbreakAlertsHeader}>🚨 Active Outbreak Warnings ({trends.summary.outbreakAlerts.length})</Text>
                          {trends.summary.outbreakAlerts.map((alert, index) => (
                            <View key={index} style={[
                              styles.outbreakAlertCard,
                              alert.alertLevel === 'CRITICAL' ? styles.alertCriticalBorder : styles.alertWarningBorder
                            ]}>
                              <Text style={styles.outbreakAlertTitle}>
                                {alert.alertLevel} Outbreak Alert
                              </Text>
                              <Text style={styles.outbreakAlertMsg}>{alert.message}</Text>
                              <Text style={styles.outbreakAlertAction}>
                                Required Action: Increase surveillance and diagnostic supply kit distribution (Malaria RDTs/antibiotics) to {alert.region} Clinic.
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : (
                        <View style={styles.noOutbreaksCard}>
                          <Text style={styles.noOutbreaksText}>✅ No active localized outbreaks detected this week.</Text>
                        </View>
                      )}

                      {/* Stat summary cards */}
                      <View style={styles.statsRow}>
                        <View style={styles.statCard}>
                          <Text style={styles.statNum}>{trends.summary.totalReports}</Text>
                          <Text style={styles.statLabel}>Total Logs</Text>
                        </View>
                        <View style={styles.statCard}>
                          <Text style={[styles.statNum, { color: '#dc2626' }]}>
                            {trends.summary.outbreakAlerts.length}
                          </Text>
                          <Text style={styles.statLabel}>Alert Regions</Text>
                        </View>
                      </View>

                      {/* Visual Disease Distribution Chart */}
                      <Text style={styles.chartTitle}>Reports by Disease Type (All-Time)</Text>
                      <View style={styles.chartContainer}>
                        {trends.charts.diseaseChart.slice(0, 6).map((item, index) => (
                          <View key={index} style={styles.barChartRow}>
                            <Text style={styles.chartBarLabel} numberOfLines={1}>{item.name}</Text>
                            <View style={styles.chartBarTrack}>
                              {/* Calculate width percentage based on max count */}
                              <View style={[
                                styles.chartBarFill, 
                                { width: `${(item.count / trends.charts.diseaseChart[0].count) * 100}%` }
                              ]} />
                            </View>
                            <Text style={styles.chartBarValue}>{item.count}</Text>
                          </View>
                        ))}
                      </View>

                      {/* Geographic Distribution Chart */}
                      <Text style={styles.chartTitle}>Reports by Community Clinic Catchment</Text>
                      <View style={styles.chartContainer}>
                        {trends.charts.regionChart.map((item, index) => (
                          <View key={index} style={styles.barChartRow}>
                            <Text style={styles.chartBarLabel} numberOfLines={1}>{item.name}</Text>
                            <View style={styles.chartBarTrack}>
                              <View style={[
                                styles.chartBarFill, 
                                { 
                                  width: `${(item.count / (trends.charts.regionChart[0]?.count || 1)) * 100}%`,
                                  backgroundColor: '#0d9488'
                                }
                              ]} />
                            </View>
                            <Text style={styles.chartBarValue}>{item.count}</Text>
                          </View>
                        ))}
                      </View>

                      {/* Daily reporting rate */}
                      <Text style={styles.chartTitle}>Daily Reporting Rate (Past 7 Days)</Text>
                      <View style={styles.chartContainer}>
                        {trends.charts.dailyChart.map((item, index) => (
                          <View key={index} style={styles.barChartRow}>
                            <Text style={styles.chartBarLabel}>{item.date}</Text>
                            <View style={styles.chartBarTrack}>
                              <View style={[
                                styles.chartBarFill, 
                                { 
                                  width: `${(item.count / Math.max(...trends.charts.dailyChart.map(o => o.count), 1)) * 100}%`,
                                  backgroundColor: '#3b82f6'
                                }
                              ]} />
                            </View>
                            <Text style={styles.chartBarValue}>{item.count}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Tab Navigation Footer */}
        <View style={styles.tabBar}>
          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'home' && styles.tabItemActive]}
            onPress={() => setActiveTab('home')}
          >
            <Text style={[styles.tabEmoji, activeTab === 'home' && styles.tabEmojiActive]}>🏠</Text>
            <Text style={[styles.tabLabel, activeTab === 'home' && styles.tabLabelActive]}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'checker' && styles.tabItemActive]}
            onPress={() => setActiveTab('checker')}
          >
            <Text style={[styles.tabEmoji, activeTab === 'checker' && styles.tabEmojiActive]}>🩺</Text>
            <Text style={[styles.tabLabel, activeTab === 'checker' && styles.tabLabelActive]}>Predictor</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'facilities' && styles.tabItemActive]}
            onPress={() => setActiveTab('facilities')}
          >
            <Text style={[styles.tabEmoji, activeTab === 'facilities' && styles.tabEmojiActive]}>🏥</Text>
            <Text style={[styles.tabLabel, activeTab === 'facilities' && styles.tabLabelActive]}>Clinics</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabItem, activeTab === 'surveillance' && styles.tabItemActive]}
            onPress={() => setActiveTab('surveillance')}
          >
            <Text style={[styles.tabEmoji, activeTab === 'surveillance' && styles.tabEmojiActive]}>📊</Text>
            <Text style={[styles.tabLabel, activeTab === 'surveillance' && styles.tabLabelActive]}>Surveillance</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webWrapper: {
    flex: 1,
    backgroundColor: '#0f172a', // deep dark workspace layout
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: Platform.OS === 'web' ? '100vh' : '100%'
  },
  mobileContainer: {
    width: Platform.OS === 'web' ? '430px' : '100%',
    height: Platform.OS === 'web' ? '860px' : '100%',
    backgroundColor: '#f8fafc', // app canvas background
    borderRadius: Platform.OS === 'web' ? 24 : 0,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: Platform.OS === 'web' ? 6 : 0,
    borderColor: '#334155', // metallic border frame
    flexDirection: 'column'
  },
  sidebarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 999,
    flexDirection: 'row'
  },
  sidebarCloseArea: {
    flex: 1
  },
  sidebarPanel: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 280,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
    zIndex: 1000
  },
  sidebarHeader: {
    backgroundColor: '#0f766e',
    paddingTop: 45,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  sidebarHeaderTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold'
  },
  sidebarCloseBtn: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    padding: 4
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  sidebarItemIcon: {
    fontSize: 20,
    marginRight: 16,
    width: 30,
    textAlign: 'center'
  },
  sidebarItemText: {
    fontSize: 15,
    color: '#334155',
    fontWeight: '500'
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  hamburgerBtn: {
    marginRight: 12,
    padding: 4
  },
  hamburgerText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold'
  },
  header: {
    backgroundColor: '#0f766e', // deep teal
    paddingTop: 45,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#0d9488'
  },
  logoTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'HelveticaNeue-Bold' : 'sans-serif-condensed'
  },
  logoSubtitle: {
    color: '#99f6e4',
    fontSize: 12,
    fontWeight: '300'
  },
  locationSelector: {
    backgroundColor: '#0d9488',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: '#14b8a6'
  },
  locationLabel: {
    color: '#ccfbf1',
    fontSize: 9,
    fontWeight: '600'
  },
  locationValue: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  dropdown: {
    position: 'absolute',
    top: 95,
    right: 20,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 99,
    width: 180,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  freeTextContainer: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'center'
  },
  freeTextInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#ffffff',
    fontSize: 14,
    color: '#334155'
  },
  addFreeTextBtn: {
    backgroundColor: '#0f766e',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginLeft: 10,
    justifyContent: 'center',
    alignItems: 'center'
  },
  addFreeTextBtnText: {
    color: '#ffffff',
    fontWeight: 'bold'
  },
  warningBox: {
    backgroundColor: '#fff1f2',
    borderColor: '#fecdd3',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 15
  },
  warningText: {
    color: '#e11d48',
    fontSize: 13,
    fontWeight: '500'
  },
  body: {
    flex: 1
  },
  bodyContent: {
    padding: 20
  },
  // Tab Bar styles
  tabBar: {
    height: 75,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 12,
    paddingTop: 8
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1
  },
  tabItemActive: {
    borderTopWidth: 3,
    borderTopColor: '#0f766e',
    marginTop: -8,
    paddingTop: 8
  },
  tabEmoji: {
    fontSize: 20,
    opacity: 0.6
  },
  tabEmojiActive: {
    fontSize: 22,
    opacity: 1.0
  },
  tabLabel: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 4,
    fontWeight: '500'
  },
  tabLabelActive: {
    color: '#0f766e',
    fontWeight: 'bold'
  },
  // Home styles
  cardGradient: {
    backgroundColor: '#0f766e',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#0f766e',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10
  },
  cardGradientTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8
  },
  cardGradientText: {
    color: '#ccfbf1',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16
  },
  cardGradientButton: {
    backgroundColor: '#ffffff',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignSelf: 'flex-start'
  },
  cardGradientButtonText: {
    color: '#0f766e',
    fontWeight: 'bold',
    fontSize: 13
  },
  alertBanner: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 20
  },
  alertEmoji: {
    fontSize: 24,
    marginRight: 12
  },
  alertTextContainer: {
    flex: 1
  },
  alertTitle: {
    color: '#92400e',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 4
  },
  alertText: {
    color: '#b45309',
    fontSize: 12,
    lineHeight: 16
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 10
  },
  facilityQuickCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20
  },
  quickCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  quickCardName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f766e'
  },
  quickCardDistance: {
    fontSize: 12,
    color: '#14b8a6',
    fontWeight: '600'
  },
  quickCardType: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8
  },
  quickCardHours: {
    fontSize: 12,
    color: '#475569',
    marginBottom: 12
  },
  quickCardLink: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
    alignItems: 'center'
  },
  quickCardLinkText: {
    color: '#0f766e',
    fontWeight: '600',
    fontSize: 12
  },
  disclaimerBox: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  disclaimerTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#64748b',
    marginBottom: 4,
    textTransform: 'uppercase'
  },
  disclaimerText: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 15,
    fontStyle: 'italic'
  },
  // Symptom checker styles
  tabHeaderTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f766e',
    marginBottom: 6
  },
  tabHeaderDesc: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 16
  },
  selectedBox: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16
  },
  selectedBoxLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 10
  },
  emptySelectedText: {
    fontSize: 12,
    color: '#94a3b8',
    fontStyle: 'italic'
  },
  symptomTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  symptomTagActive: {
    backgroundColor: '#0f766e',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center'
  },
  symptomTagActiveText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '500'
  },
  clearLink: {
    alignSelf: 'flex-end',
    marginTop: 8
  },
  clearLinkText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600'
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#334155',
    marginBottom: 12
  },
  symptomDropdownSelector: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#0f766e',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center'
  },
  symptomDropdownLabel: {
    color: '#0f766e',
    fontWeight: 'bold',
    fontSize: 14
  },
  symptomDropdownContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 4,
    maxHeight: 250,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4
  },
  dropdownSearchInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    margin: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    fontSize: 13
  },
  symptomDropdownList: {
    paddingBottom: 8
  },
  symptomListScroll: {
    maxHeight: 160,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  symptomListGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  symptomTagItem: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12
  },
  symptomTagItemText: {
    color: '#475569',
    fontSize: 11
  },
  emptySearchText: {
    color: '#94a3b8',
    fontSize: 12,
    fontStyle: 'italic',
    padding: 10,
    width: '100%',
    textAlign: 'center'
  },
  submitButton: {
    backgroundColor: '#0f766e',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  submitButtonDisabled: {
    backgroundColor: '#93c5fd',
    opacity: 0.5
  },
  submitButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14
  },
  errorBox: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 12,
    textAlign: 'center'
  },
  // Prediction result card styles
  resultsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3
  },
  resultsHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  diseaseNameText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1
  },
  confidenceBadge: {
    backgroundColor: '#ccfbf1',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8
  },
  confidenceText: {
    color: '#0f766e',
    fontSize: 12,
    fontWeight: 'bold'
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12
  },
  severityBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6
  },
  severityHigh: {
    backgroundColor: '#fee2e2'
  },
  severityMedium: {
    backgroundColor: '#ffedd5'
  },
  severityLow: {
    backgroundColor: '#dcfce7'
  },
  severityBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155'
  },
  longevityText: {
    fontSize: 12,
    color: '#475569'
  },
  emergencyFlash: {
    backgroundColor: '#fee2e2',
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
    padding: 12,
    marginBottom: 16,
    borderRadius: 4
  },
  emergencyFlashTitle: {
    color: '#991b1b',
    fontWeight: 'bold',
    fontSize: 12,
    marginBottom: 4
  },
  emergencyFlashText: {
    color: '#b91c1c',
    fontSize: 11,
    lineHeight: 15
  },
  resultsSectionTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#475569',
    marginTop: 14,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 4
  },
  medsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9'
  },
  medText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 4
  },
  medsDisclaimer: {
    fontSize: 10,
    color: '#94a3b8',
    fontStyle: 'italic',
    marginTop: 8
  },
  adviceBox: {
    paddingLeft: 4
  },
  advText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 17,
    marginBottom: 4
  },
  referralIntro: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 8
  },
  referralItem: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10
  },
  referralHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2
  },
  referralName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f766e'
  },
  referralDistance: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#14b8a6'
  },
  referralType: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 4
  },
  referralServices: {
    fontSize: 11,
    color: '#475569',
    marginBottom: 4
  },
  referralContact: {
    fontSize: 10,
    color: '#94a3b8'
  },
  // Map styles
  mapContainer: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16
  },
  mapTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#475569',
    marginBottom: 8
  },
  mapCanvas: {
    height: 180,
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    position: 'relative',
    overflow: 'hidden'
  },
  mapGridLine: {
    position: 'absolute',
    borderColor: '#cbd5e1',
    borderWidth: 0.5,
    borderStyle: 'dashed',
    width: '100%'
  },
  mapPin: {
    position: 'absolute',
    backgroundColor: '#ffffff',
    borderColor: '#0f766e',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1
  },
  mapPinLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#334155'
  },
  mapLegend: {
    fontSize: 10,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 6,
    fontStyle: 'italic'
  },
  facilitiesList: {
    gap: 12
  },
  facilityListItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  facilityItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  facilityItemName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f766e'
  },
  facilityItemDist: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#14b8a6'
  },
  facilityItemType: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4
  },
  facilityItemHours: {
    fontSize: 11,
    color: '#475569',
    marginBottom: 2
  },
  facilityItemContact: {
    fontSize: 11,
    color: '#475569',
    marginBottom: 8
  },
  servicesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  serviceBadge: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    paddingVertical: 2,
    paddingHorizontal: 6
  },
  serviceBadgeText: {
    color: '#475569',
    fontSize: 9
  },
  // CHW View styles
  authCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center'
  },
  authTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 6
  },
  authDesc: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 16
  },
  authInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    width: '100%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12
  },
  authError: {
    color: '#ef4444',
    fontSize: 11,
    marginBottom: 12,
    fontWeight: '500'
  },
  authButton: {
    backgroundColor: '#0f766e',
    borderRadius: 8,
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center'
  },
  authButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13
  },
  chwHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: '#f1f5f9',
    padding: 10,
    borderRadius: 8
  },
  chwAuthorizedLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#0d9488'
  },
  logoutText: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '600'
  },
  outbreakAlertsContainer: {
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fca5a5'
  },
  outbreakAlertsHeader: {
    color: '#991b1b',
    fontWeight: 'bold',
    fontSize: 13,
    marginBottom: 10
  },
  outbreakAlertCard: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 4
  },
  alertCriticalBorder: {
    borderLeftColor: '#dc2626'
  },
  alertWarningBorder: {
    borderLeftColor: '#f97316'
  },
  outbreakAlertTitle: {
    fontWeight: 'bold',
    fontSize: 11,
    color: '#334155',
    textTransform: 'uppercase',
    marginBottom: 2
  },
  outbreakAlertMsg: {
    fontSize: 12,
    color: '#b91c1c',
    lineHeight: 16,
    marginBottom: 6
  },
  outbreakAlertAction: {
    fontSize: 10,
    color: '#475569',
    fontStyle: 'italic',
    lineHeight: 14
  },
  noOutbreaksCard: {
    backgroundColor: '#dcfce7',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16
  },
  noOutbreaksText: {
    color: '#166534',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center'
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center'
  },
  statNum: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f766e'
  },
  statLabel: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#475569',
    marginTop: 16,
    marginBottom: 10
  },
  chartContainer: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10
  },
  barChartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10
  },
  chartBarLabel: {
    width: 90,
    fontSize: 10,
    color: '#475569',
    marginRight: 8
  },
  chartBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    overflow: 'hidden'
  },
  chartBarFill: {
    height: '100%',
    backgroundColor: '#0f766e',
    borderRadius: 4
  },
  chartBarValue: {
    width: 22,
    fontSize: 10,
    textAlign: 'right',
    fontWeight: '600',
    color: '#334155',
    marginLeft: 8
  }
});
