import express from "express";
import { getSymptomModel, normalizeSymptomInput } from "../lib/symptomModel.js";
import { logCase } from "./cases.js";

const router = express.Router();

router.get("/symptoms", async (req, res) => {
  try {
    const model = await getSymptomModel();
    const query = String(req.query.q || "").trim();
    const data = query
      ? normalizeSymptomInput(query, model.symptoms).matches
      : model.symptoms;

    res.status(200).json({
      success: true,
      data,
      meta: {
        symptomCount: model.symptoms.length,
        diseaseCount: model.diseases.length,
        rowCount: model.rowCount,
        query: query || null,
      },
    });
  } catch (err) {
    console.error("GET /api/symptoms error:", err);
    res.status(500).json({ error: "Unable to load symptom model" });
  }
});

router.get("/model", async (req, res) => {
  try {
    const model = await getSymptomModel();
    res.status(200).json({
      success: true,
      data: model.getMetadata(),
    });
  } catch (err) {
    console.error("GET /api/model error:", err);
    res.status(500).json({ error: "Unable to load model metadata" });
  }
});

router.post("/predict", async (req, res) => {
  try {
    const {
      symptoms,
      severity = "Low",
      userLocation,
      source,
      notes,
      selectedFacility,
      reportStandard,
      logCase: shouldLogCase = true,
    } = req.body || {};
    if (
      !userLocation ||
      !Number.isFinite(userLocation.latitude) ||
      !Number.isFinite(userLocation.longitude)
    ) {
      return res.status(400).json({
        error: "Prediction failed",
        field: "userLocation",
        message:
          "User location is required to locate surrounding Hurungwe hospitals and clinics.",
      });
    }

    const model = await getSymptomModel();
    const prediction = model.predict(symptoms);

    if (shouldLogCase === false) {
      return res.status(200).json({
        success: true,
        data: prediction,
        meta: {
          model: "dataset-trained-symptom-frequency",
          datasetRows: model.rowCount,
          logged: false,
        },
      });
    }

    const result = await logCase({
      predictedDisease: prediction.predictedDisease,
      severity,
      userLocation,
      source: source || "model-prediction",
      notes,
      selectedFacility,
      reportStandard,
      prediction: {
        confidence: prediction.confidence,
        symptoms: prediction.inputSymptoms,
        corrections: prediction.corrections,
        topPredictions: prediction.topPredictions,
      },
    });
    const caseLog = {
      data: result.responseData,
      meta: result.meta,
    };

    res.status(200).json({
      success: true,
      data: prediction,
      caseLog,
      meta: {
        model: "dataset-trained-symptom-frequency",
        datasetRows: model.rowCount,
        logged: true,
      },
    });
  } catch (err) {
    if (err.status === 400 || err.message.includes("symptom")) {
      return res.status(400).json({
        error: "Prediction failed",
        message: err.message,
      });
    }
    console.error("POST /api/predict error:", err);
    res.status(500).json({ error: "Unable to generate prediction" });
  }
});

export default router;
