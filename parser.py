import os

# Define directories and files
structure = {
    "routes": ["search.js"],
    "services": ["walmartScraper.js"],
    "utils": ["conversions.js"],
    "middleware": ["asyncHandler.js", "errorHandler.js"]
}

# Create directories and empty files
for folder, files in structure.items():
    os.makedirs(folder, exist_ok=True)
    for file in files:
        file_path = os.path.join(folder, file)
        if not os.path.exists(file_path):
            with open(file_path, "w") as f:
                pass  # create empty file

# Create the main server file
if not os.path.exists("server.js"):
    with open("server.js", "w") as f:
        pass

print("✅ Project structure created!")
