"""
Production-Ready Severity Classifier Wrapper
EfficientNet-B0 with Uncertainty Detection

Usage:
    from severity_classifier_wrapper import SeverityClassifierProduction
    
    classifier = SeverityClassifierProduction('best_efficientnet_severity.keras')
    result = classifier.predict('image.jpg')
    
    if result['is_uncertain']:
        print("Manual inspection needed")
    else:
        print(f"Severity: {result['predicted_label']}")
"""

import tensorflow as tf
from tensorflow import keras
import numpy as np

class SeverityClassifierProduction:
    """
    Production-ready severity classifier with uncertainty detection.
    
    Features:
    - 70% confidence threshold
    - Entropy-based uncertainty detection
    - Returns 'UNCERTAIN' for ambiguous cases
    - Prevents false 'Critical' predictions
    """
    
    def __init__(self, model_path, img_size=224, confidence_threshold=0.65, entropy_threshold=1.2):
        self.model = keras.models.load_model(model_path, compile=False)
        self.img_size = img_size
        self.confidence_threshold = confidence_threshold
        self.entropy_threshold = entropy_threshold
        self.severity_names = ['No Damage', 'Minor', 'Moderate', 'Severe', 'Critical']
        
        print(f"✅ Model loaded from: {model_path}")
        print(f"   • Confidence threshold: {confidence_threshold*100:.0f}%")
    
    def predict(self, image_path):
        """Predict severity for a single image."""
        try:
            # Load and preprocess
            img = keras.preprocessing.image.load_img(
                image_path, 
                target_size=(self.img_size, self.img_size)
            )
            img_array = keras.preprocessing.image.img_to_array(img)
            img_array = np.expand_dims(img_array, axis=0)
            img_array = tf.keras.applications.efficientnet.preprocess_input(img_array)
            
            # Predict
            predictions = self.model.predict(img_array, verbose=0)[0]
            
            # Calculate metrics
            entropy = -np.sum(predictions * np.log(predictions + 1e-10))
            max_prob = np.max(predictions)
            pred_class = np.argmax(predictions)
            
            # Uncertainty check
            is_uncertain = (max_prob < self.confidence_threshold) or (entropy > self.entropy_threshold)
            
            # Top 3 predictions
            top_3_idx = np.argsort(predictions)[-3:][::-1]
            
            # Recommendation
            if is_uncertain:
                recommendation = f"⚠️ Uncertain (< {self.confidence_threshold*100:.0f}% confidence). Manual inspection."
            elif pred_class == 4 and max_prob < 0.85:
                recommendation = "⚠️ Critical with moderate confidence. Verify manually."
            elif pred_class >= 3:
                recommendation = "🔴 Severe/Critical damage. Immediate inspection required."
            elif pred_class == 2:
                recommendation = "🟠 Moderate damage. Schedule inspection."
            elif pred_class == 1:
                recommendation = "🟡 Minor damage. Monitor for changes."
            else:
                recommendation = "🟢 No significant damage detected."
            
            return {
                'predicted_class': int(pred_class) if not is_uncertain else -1,
                'predicted_label': self.severity_names[pred_class] if not is_uncertain else 'UNCERTAIN',
                'confidence': float(max_prob * 100),
                'entropy': float(entropy),
                'is_uncertain': bool(is_uncertain),
                'all_probabilities': predictions.tolist(),
                'top_3': [(int(idx), self.severity_names[idx], float(predictions[idx]*100)) 
                          for idx in top_3_idx],
                'recommendation': recommendation
            }
            
        except Exception as e:
            return {'error': str(e)}
    
    def predict_batch(self, image_paths):
        """Predict severity for multiple images."""
        return [self.predict(img_path) for img_path in image_paths]
    
    def get_model_info(self):
        """Get model configuration."""
        return {
            'img_size': self.img_size,
            'confidence_threshold': self.confidence_threshold,
            'entropy_threshold': self.entropy_threshold,
            'severity_classes': self.severity_names,
            'architecture': 'EfficientNet-B0'
        }
