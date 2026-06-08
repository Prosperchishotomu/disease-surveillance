package src;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.BufferedReader;
import java.io.FileReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class PredictorServer {

    // Symptoms and Classes Vocabulary
    private static List<String> symptomNames = new ArrayList<>();
    private static Map<String, Integer> symptomNameToIndex = new HashMap<>();
    private static List<String> classNames = new ArrayList<>();
    private static Map<String, Integer> classToIndex = new HashMap<>();

    // Model Parameters
    private static int totalInstances = 0;
    private static int[] classCounts; // [classIndex]
    private static int[][] symptomCountsForClass; // [classIndex][symptomIndex] (counts when symptom is 1)
    
    // Log probabilities for Naive Bayes
    private static double[] priorLogProb; // [classIndex]
    private static double[][] logCondP1; // [classIndex][symptomIndex] -> log P(S_i = 1 | C)
    private static double[][] logCondP0; // [classIndex][symptomIndex] -> log P(S_i = 0 | C)

    public static void main(String[] args) {
        String trainingPath = "../dataset/Training_Augmented.csv";
        String testingPath = "../dataset/Testing.csv";
        
        System.out.println("Starting Rural Health AI ML Service...");
        
        // 1. Train Model
        try {
            trainModel(trainingPath);
            System.out.println("Model training completed successfully.");
            System.out.println("Loaded " + symptomNames.size() + " symptoms.");
            System.out.println("Loaded " + classNames.size() + " target diseases.");
            System.out.println("Total training samples: " + totalInstances);
        } catch (Exception e) {
            System.err.println("Fatal error during model training: " + e.getMessage());
            e.printStackTrace();
            System.exit(1);
        }

        // 2. Evaluate Model
        try {
            double accuracy = evaluateModel(testingPath);
            System.out.printf("Model evaluation on test dataset: %.2f%% accuracy.%n", accuracy * 100.0);
        } catch (Exception e) {
            System.err.println("Warning: Evaluation failed: " + e.getMessage());
        }

        // 3. Start HTTP Server
        int port = 5000;
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
            server.createContext("/predict", new PredictHandler());
            server.createContext("/health", new HealthHandler());
            server.setExecutor(null); // default executor
            System.out.println("Java ML Service is listening on port " + port);
            server.start();
        } catch (IOException e) {
            System.err.println("Failed to start HTTP server on port " + port + ": " + e.getMessage());
            e.printStackTrace();
        }
    }

    private static void trainModel(String csvPath) throws IOException {
        try (BufferedReader br = new BufferedReader(new FileReader(csvPath))) {
            String headerLine = br.readLine();
            if (headerLine == null) {
                throw new IOException("Training CSV file is empty");
            }
            
            // Parse Header
            String[] headers = headerLine.split(",");
            int numSymptoms = headers.length - 1; // Last column is prognosis
            
            for (int i = 0; i < numSymptoms; i++) {
                String symptom = headers[i].trim().replace("\"", "");
                symptomNames.add(symptom);
                symptomNameToIndex.put(symptom, i);
            }

            // First pass: scan file to identify unique classes and allocate arrays
            List<String[]> dataRows = new ArrayList<>();
            Set<String> uniqueClasses = new HashSet<>();
            String line;
            
            while ((line = br.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                String[] parts = line.split(",");
                if (parts.length < headers.length) continue;
                
                String prognosis = parts[parts.length - 1].trim().replace("\"", "");
                uniqueClasses.add(prognosis);
                dataRows.add(parts);
            }
            
            // Populate classes list
            for (String prognosis : uniqueClasses) {
                classNames.add(prognosis);
                classToIndex.put(prognosis, classNames.size() - 1);
            }
            
            int numClasses = classNames.size();
            totalInstances = dataRows.size();
            classCounts = new int[numClasses];
            symptomCountsForClass = new int[numClasses][numSymptoms];
            
            // Second pass: count occurrences
            for (String[] row : dataRows) {
                String prognosis = row[row.length - 1].trim().replace("\"", "");
                int classIdx = classToIndex.get(prognosis);
                classCounts[classIdx]++;
                
                for (int s = 0; s < numSymptoms; s++) {
                    int val = Integer.parseInt(row[s].trim());
                    if (val == 1) {
                        symptomCountsForClass[classIdx][s]++;
                    }
                }
            }
            
            // Compute Log Probabilities
            priorLogProb = new double[numClasses];
            logCondP1 = new double[numClasses][numSymptoms];
            logCondP0 = new double[numClasses][numSymptoms];
            
            for (int c = 0; c < numClasses; c++) {
                priorLogProb[c] = Math.log((double) classCounts[c] / totalInstances);
                for (int s = 0; s < numSymptoms; s++) {
                    // Laplace smoothing: add 1 to numerator, add 2 to denominator
                    double p1 = (double) (symptomCountsForClass[c][s] + 1) / (classCounts[c] + 2);
                    double p0 = 1.0 - p1;
                    
                    logCondP1[c][s] = Math.log(p1);
                    logCondP0[c][s] = Math.log(p0);
                }
            }
        }
    }

    private static double evaluateModel(String csvPath) throws IOException {
        int correctCount = 0;
        int totalTestCount = 0;
        
        try (BufferedReader br = new BufferedReader(new FileReader(csvPath))) {
            String headerLine = br.readLine(); // Skip header
            String line;
            
            while ((line = br.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                String[] parts = line.split(",");
                if (parts.length <= symptomNames.size()) continue;
                
                int[] inputVector = new int[symptomNames.size()];
                for (int s = 0; s < symptomNames.size(); s++) {
                    inputVector[s] = Integer.parseInt(parts[s].trim());
                }
                
                String actualPrognosis = parts[parts.length - 1].trim().replace("\"", "");
                
                PredictionResult prediction = predict(inputVector);
                if (prediction.diseaseName.equalsIgnoreCase(actualPrognosis)) {
                    correctCount++;
                }
                totalTestCount++;
            }
        }
        
        return totalTestCount == 0 ? 0.0 : (double) correctCount / totalTestCount;
    }

    private static PredictionResult predict(int[] activeSymptomVector) {
        int numClasses = classNames.size();
        double[] scores = new double[numClasses];
        double maxScore = Double.NEGATIVE_INFINITY;
        
        for (int c = 0; c < numClasses; c++) {
            scores[c] = priorLogProb[c];
            for (int s = 0; s < symptomNames.size(); s++) {
                if (activeSymptomVector[s] == 1) {
                    scores[c] += logCondP1[c][s];
                } else {
                    scores[c] += logCondP0[c][s];
                }
            }
            if (scores[c] > maxScore) {
                maxScore = scores[c];
            }
        }
        
        // Softmax normalization of scores to compute relative probabilities
        double[] expScores = new double[numClasses];
        double sumExps = 0.0;
        for (int c = 0; c < numClasses; c++) {
            // Subtract maxScore for numerical stability
            expScores[c] = Math.exp(scores[c] - maxScore);
            sumExps += expScores[c];
        }
        
        int bestClassIdx = -1;
        double bestProb = -1.0;
        for (int c = 0; c < numClasses; c++) {
            double prob = expScores[c] / sumExps;
            if (prob > bestProb) {
                bestProb = prob;
                bestClassIdx = c;
            }
        }
        
        String diseaseName = classNames.get(bestClassIdx);
        return new PredictionResult(diseaseName, bestProb);
    }

    // Prediction Result container
    private static class PredictionResult {
        String diseaseName;
        double confidence;
        
        PredictionResult(String diseaseName, double confidence) {
            this.diseaseName = diseaseName;
            this.confidence = confidence;
        }
    }

    // HTTP Handler for Prediction API
    static class PredictHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            // Enable CORS
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "POST, OPTIONS");
            exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
            
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }
            
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                sendResponse(exchange, 405, "{\"error\": \"Method not allowed. Use POST.\"}");
                return;
            }
            
            try {
                // Read Request Body
                StringBuilder reqBody = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(exchange.getRequestBody(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        reqBody.append(line);
                    }
                }
                
                String json = reqBody.toString();
                
                // Parse symptoms list from simple JSON payload: {"symptoms": ["itching", "skin_rash"]}
                List<String> userSymptoms = parseSymptomsFromJson(json);
                
                // Construct feature vector
                int[] activeSymptomVector = new int[symptomNames.size()];
                for (String symptom : userSymptoms) {
                    symptom = symptom.trim().toLowerCase();
                    if (symptomNameToIndex.containsKey(symptom)) {
                        activeSymptomVector[symptomNameToIndex.get(symptom)] = 1;
                    }
                }
                
                // Predict
                PredictionResult result = predict(activeSymptomVector);
                
                // Serialize JSON manually to maintain zero-dependency execution
                String responseJson = String.format(
                        "{\"disease\": \"%s\", \"confidence\": %.4f}",
                        result.diseaseName,
                        result.confidence
                );
                
                sendResponse(exchange, 200, responseJson);
            } catch (Exception e) {
                e.printStackTrace();
                sendResponse(exchange, 500, "{\"error\": \"Internal server error: " + e.getMessage() + "\"}");
            }
        }

        private List<String> parseSymptomsFromJson(String json) {
            List<String> list = new ArrayList<>();
            // Target the contents of [ ... ]
            int startIndex = json.indexOf('[');
            int endIndex = json.indexOf(']');
            if (startIndex == -1 || endIndex == -1 || startIndex >= endIndex) {
                return list;
            }
            
            String arrayContent = json.substring(startIndex + 1, endIndex);
            if (arrayContent.trim().isEmpty()) {
                return list;
            }
            
            String[] tokens = arrayContent.split(",");
            for (String t : tokens) {
                // Remove quotes and trim spaces
                String cleanToken = t.replace("\"", "").replace("'", "").trim();
                if (!cleanToken.isEmpty()) {
                    list.add(cleanToken);
                }
            }
            return list;
        }
    }

    // HTTP Handler for Health Endpoint
    static class HealthHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            String response = "{\"status\": \"UP\", \"model\": \"Bernoulli Naive Bayes\", \"symptoms_count\": " + symptomNames.size() + "}";
            sendResponse(exchange, 200, response);
        }
    }

    private static void sendResponse(HttpExchange exchange, int statusCode, String responseText) throws IOException {
        byte[] bytes = responseText.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }
}
