package src;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.FileReader;
import java.io.FileWriter;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class DataAugmenter {

    public static void main(String[] args) {
        String inputCsv = "../dataset/Training.csv";
        String outputCsv = "../dataset/Training_Augmented.csv";
        int multiplier = 10; // 10x original dataset size

        // Probabilities for noise injection
        double forgetSymptomProb = 0.25; // 25% chance to drop a symptom
        double randomSymptomProb = 0.05; // 5% chance to add a random symptom

        Random random = new Random(42); // Fixed seed for reproducibility

        System.out.println("Starting Dataset Augmentation...");
        System.out.println("Input: " + inputCsv);
        System.out.println("Output: " + outputCsv);

        try (BufferedReader br = new BufferedReader(new FileReader(inputCsv));
             BufferedWriter bw = new BufferedWriter(new FileWriter(outputCsv))) {

            String header = br.readLine();
            if (header == null) {
                System.err.println("Empty input file!");
                return;
            }

            // Write header to the new file
            bw.write(header);
            bw.newLine();

            List<String> originalRows = new ArrayList<>();
            String line;
            while ((line = br.readLine()) != null) {
                if (!line.trim().isEmpty()) {
                    originalRows.add(line);
                }
            }

            int originalCount = originalRows.size();
            System.out.println("Original dataset size: " + originalCount + " rows.");

            int totalWritten = 0;

            for (String row : originalRows) {
                String[] parts = row.split(",");
                String prognosis = parts[parts.length - 1];
                
                int numFeatures = parts.length - 1;
                int[] features = new int[numFeatures];
                for (int i = 0; i < numFeatures; i++) {
                    features[i] = Integer.parseInt(parts[i].trim());
                }

                // 1. Write the original exact row
                bw.write(row);
                bw.newLine();
                totalWritten++;

                // 2. Write augmented copies
                for (int m = 1; m < multiplier; m++) {
                    StringBuilder augmentedRow = new StringBuilder();
                    for (int i = 0; i < numFeatures; i++) {
                        int val = features[i];
                        
                        if (val == 1) {
                            if (random.nextDouble() < forgetSymptomProb) {
                                val = 0; // Flip 1 to 0
                            }
                        } else {
                            if (random.nextDouble() < randomSymptomProb) {
                                val = 1; // Flip 0 to 1
                            }
                        }
                        
                        augmentedRow.append(val).append(",");
                    }
                    // Append prognosis
                    augmentedRow.append(prognosis).append(","); // Kaggle dataset has trailing commas often, but let's keep original format
                    bw.write(augmentedRow.toString());
                    bw.newLine();
                    totalWritten++;
                }
            }

            System.out.println("Augmentation complete!");
            System.out.println("Total rows generated: " + totalWritten + " (Multiplier: " + multiplier + "x)");

        } catch (IOException e) {
            e.printStackTrace();
        }
    }
}
