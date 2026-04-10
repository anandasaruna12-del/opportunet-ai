import matplotlib.pyplot as plt
import numpy as np

# ===== YOUR REAL METRICS =====
accuracy = 0.625
precision = 0.600
recall = 0.750
f1_score = 0.667

# ===== GRAPH 1: METRICS BAR CHART =====
metrics = ["Accuracy", "Precision", "Recall", "F1-Score"]
values = [accuracy, precision, recall, f1_score]

plt.figure()
plt.bar(metrics, values)
plt.ylim(0, 1)
plt.title("Performance Metrics of OpportuNet AI")
plt.ylabel("Score")
plt.xlabel("Metric")
plt.grid(axis="y")

plt.savefig("metrics_bar_chart.png")
plt.show()

# ===== GRAPH 2: CONFUSION MATRIX =====
conf_matrix = np.array([[4, 4],
                        [2, 6]])

plt.figure()
plt.imshow(conf_matrix)
plt.colorbar()

plt.xticks([0, 1], ["Not Relevant", "Relevant"])
plt.yticks([0, 1], ["Not Recommended", "Recommended"])

plt.xlabel("Actual")
plt.ylabel("Predicted")
plt.title("Confusion Matrix")

for i in range(2):
    for j in range(2):
        plt.text(j, i, conf_matrix[i, j], ha="center", va="center")

plt.savefig("confusion_matrix.png")
plt.show()

# ===== GRAPH 3: PRECISION vs RECALL =====
plt.figure()
plt.bar(["Precision", "Recall"], [precision, recall])
plt.ylim(0, 1)
plt.title("Precision vs Recall Comparison")
plt.ylabel("Score")
plt.grid(axis="y")

plt.savefig("precision_recall.png")
plt.show()
