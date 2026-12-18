from typing import List, Optional, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from app.schemas import CategorizeResponse, FeedbackSample

# Curated baseline corpus covering the 12 default expense categories
SEED_CORPUS: List[Tuple[str, str]] = [
    # Food & Dining
    ("Swiggy order 450", "Food & Dining"),
    ("Zomato dinner delivery", "Food & Dining"),
    ("Starbucks coffee and sandwich", "Food & Dining"),
    ("BigBasket weekly groceries vegetables milk", "Food & Dining"),
    ("Blinkit quick grocery order", "Food & Dining"),
    ("Dominos pizza lunch", "Food & Dining"),
    ("McDonalds burger meal", "Food & Dining"),
    ("Restaurant dinner with friends", "Food & Dining"),
    ("Bakery breakfast cafe", "Food & Dining"),
    ("Zepto groceries fruits snacks", "Food & Dining"),
    # Transportation
    ("Uber ride 220", "Transportation"),
    ("Ola cab airport trip", "Transportation"),
    ("Rapido bike taxi commute", "Transportation"),
    ("Metro smart card recharge", "Transportation"),
    ("IndianOil petrol pump fuel", "Transportation"),
    ("HPCL diesel refill car", "Transportation"),
    ("Fastag toll highway", "Transportation"),
    ("City bus ticket pass", "Transportation"),
    ("Parking fee mall", "Transportation"),
    ("Auto rickshaw commute", "Transportation"),
    # Shopping
    ("Amazon purchase 1500", "Shopping"),
    ("Flipkart electronics order", "Shopping"),
    ("Myntra clothing shoes", "Shopping"),
    ("Ajio fashion jacket", "Shopping"),
    ("Decathlon sports gear", "Shopping"),
    ("IKEA home decor furniture", "Shopping"),
    ("Apple Store accessories charger", "Shopping"),
    ("Croma appliance mixer", "Shopping"),
    ("Reliance Trends apparel", "Shopping"),
    ("Nike running shoes", "Shopping"),
    # Entertainment
    ("BookMyShow movie tickets IMAX", "Entertainment"),
    ("PVR cinema popcorn", "Entertainment"),
    ("PlayStation game purchase", "Entertainment"),
    ("Steam video game", "Entertainment"),
    ("Concert live show pass", "Entertainment"),
    ("Bowling arcade weekend", "Entertainment"),
    ("Amusement park tickets", "Entertainment"),
    ("Comedy club tickets", "Entertainment"),
    # Healthcare
    ("Apollo Pharmacy medicines", "Healthcare"),
    ("MedPlus tablet prescription", "Healthcare"),
    ("Practo doctor consultation", "Healthcare"),
    ("Dental clinic checkup", "Healthcare"),
    ("1mg lab blood test diagnostics", "Healthcare"),
    ("Hospital clinic visit", "Healthcare"),
    ("Optician eye glasses", "Healthcare"),
    ("Physiotherapy session", "Healthcare"),
    # Education
    ("Coursera online course certificate", "Education"),
    ("Udemy programming bootcamp", "Education"),
    ("College semester tuition fee", "Education"),
    ("Textbooks stationery notebook", "Education"),
    ("OReilly technical book", "Education"),
    ("Exam registration fee", "Education"),
    ("Workshop seminar training", "Education"),
    # Housing
    ("Apartment monthly rent", "Housing"),
    ("House rent landlord transfer", "Housing"),
    ("Society maintenance charges", "Housing"),
    ("Plumber home repair", "Housing"),
    ("Electrician house maintenance", "Housing"),
    ("Property lease deposit", "Housing"),
    # Utilities
    ("Electricity power bill BESCOM", "Utilities"),
    ("Airtel fiber broadband internet", "Utilities"),
    ("Jio postpaid mobile recharge", "Utilities"),
    ("Municipal water bill", "Utilities"),
    ("Indane cooking gas cylinder", "Utilities"),
    ("Piped gas utility payment", "Utilities"),
    ("WiFi internet monthly bill", "Utilities"),
    # Travel
    ("IndiGo flight ticket booking", "Travel"),
    ("MakeMyTrip hotel reservation", "Travel"),
    ("Airbnb weekend stay", "Travel"),
    ("IRCTC railway train ticket", "Travel"),
    ("Goibibo resort booking", "Travel"),
    ("Travel visa luggage fees", "Travel"),
    # Personal Care
    ("Urban Company salon haircut", "Personal Care"),
    ("Cultfit gym membership", "Personal Care"),
    ("Spa massage grooming", "Personal Care"),
    ("Nykaa skincare cosmetics", "Personal Care"),
    ("Barbershop beard trim", "Personal Care"),
    ("Fitness trainer yoga class", "Personal Care"),
    # Subscriptions
    ("Netflix monthly subscription", "Subscriptions"),
    ("Spotify premium plan", "Subscriptions"),
    ("YouTube Premium membership", "Subscriptions"),
    ("Amazon Prime annual subscription", "Subscriptions"),
    ("iCloud Google One storage plan", "Subscriptions"),
    ("ChatGPT Plus SaaS subscription", "Subscriptions"),
    # Other
    ("Bank service charge miscellaneous", "Other"),
    ("Charity donation NGO", "Other"),
    ("Gift envelope cash misc", "Other"),
    ("Courier postage parcel", "Other"),
]

KEYWORD_RULES: List[Tuple[str, List[str]]] = [
    ("Food & Dining", ["swiggy", "zomato", "restaurant", "cafe", "coffee", "starbucks", "pizza", "burger", "grocery", "groceries", "bigbasket", "blinkit", "zepto", "food", "dinner", "lunch", "breakfast", "bakery"]),
    ("Transportation", ["uber", "ola", "rapido", "metro", "petrol", "diesel", "fuel", "cab", "taxi", "auto", "parking", "fastag", "toll", "bus"]),
    ("Shopping", ["amazon", "flipkart", "myntra", "ajio", "mall", "store", "shopping", "clothes", "shoes", "ikea", "croma", "decathlon"]),
    ("Entertainment", ["bookmyshow", "pvr", "inox", "movie", "cinema", "concert", "game", "steam", "playstation", "bowling"]),
    ("Healthcare", ["apollo", "medplus", "1mg", "pharmacy", "hospital", "doctor", "clinic", "medical", "medicine", "dental", "lab", "health"]),
    ("Education", ["coursera", "udemy", "tuition", "school", "college", "textbook", "course", "exam", "workshop", "oreilly"]),
    ("Housing", ["rent", "landlord", "society maintenance", "mortgage", "lease", "plumber", "electrician"]),
    ("Utilities", ["electricity", "bescom", "water bill", "gas", "internet", "wifi", "broadband", "airtel", "jio", "recharge", "utility"]),
    ("Travel", ["flight", "indigo", "vistara", "airlines", "hotel", "airbnb", "makemytrip", "goibibo", "irctc", "resort", "trip"]),
    ("Personal Care", ["salon", "spa", "gym", "cultfit", "fitness", "haircut", "grooming", "nykaa", "skincare", "yoga"]),
    ("Subscriptions", ["netflix", "spotify", "youtube premium", "prime", "icloud", "google one", "subscription", "membership", "saas"]),
]


class ExpenseCategorizer:
    def __init__(self) -> None:
        self.pipeline: Optional[Pipeline] = None
        self.is_trained: bool = False
        self.feedback_count: int = 0
        self.train([])

    def train(self, feedback_samples: List[FeedbackSample]) -> None:
        texts: List[str] = [text for text, _ in SEED_CORPUS]
        labels: List[str] = [label for _, label in SEED_CORPUS]

        # Weight user feedback samples so corrections take effect reliably
        for sample in feedback_samples:
            combined = f"{sample.inputText} {sample.merchantName or ''}".strip()
            if combined and sample.correctedCategory:
                for _ in range(4):
                    texts.append(combined)
                    labels.append(sample.correctedCategory)

        pipeline = Pipeline(
            [
                ("tfidf", TfidfVectorizer(ngram_range=(1, 2), lowercase=True, stop_words="english")),
                ("clf", LogisticRegression(max_iter=1000, C=2.5, random_state=42)),
            ]
        )
        pipeline.fit(texts, labels)
        self.pipeline = pipeline
        self.is_trained = True
        self.feedback_count = len(feedback_samples)

    @staticmethod
    def _keyword_match(text: str) -> Optional[str]:
        lowered = text.lower()
        for category, keywords in KEYWORD_RULES:
            if any(kw in lowered for kw in keywords):
                return category
        return None

    def predict(
        self,
        title: str,
        merchant_name: Optional[str] = None,
        description: Optional[str] = None,
        feedback_samples: Optional[List[FeedbackSample]] = None,
    ) -> CategorizeResponse:
        if feedback_samples:
            self.train(feedback_samples)

        combined = " ".join(part for part in [title, merchant_name, description] if part).strip()
        if not combined:
            return CategorizeResponse(
                predictedCategory="Other",
                confidence=0.35,
                method="empty-input-fallback",
                fallbackUsed=True,
            )

        # Check exact user feedback match first
        if feedback_samples:
            lowered_combined = combined.lower()
            for sample in reversed(feedback_samples):
                sample_text = f"{sample.inputText} {sample.merchantName or ''}".strip().lower()
                if sample_text and (sample_text in lowered_combined or lowered_combined in sample_text):
                    return CategorizeResponse(
                        predictedCategory=sample.correctedCategory,
                        confidence=0.96,
                        method="user-feedback-ml",
                        fallbackUsed=False,
                    )

        # Trained Scikit-learn ML classification
        ml_category = "Other"
        ml_confidence = 0.0
        if self.pipeline is not None and self.is_trained:
            probs = self.pipeline.predict_proba([combined])[0]
            best_idx = int(probs.argmax())
            ml_category = str(self.pipeline.classes_[best_idx])
            ml_confidence = float(probs[best_idx])

        kw_category = self._keyword_match(combined)

        # Boost confidence when keyword baseline and trained ML agree
        if kw_category and kw_category == ml_category:
            boosted = min(0.99, round(max(ml_confidence, 0.78) + 0.12, 4))
            return CategorizeResponse(
                predictedCategory=ml_category,
                confidence=boosted,
                method="sklearn-tfidf-logreg+keyword",
                fallbackUsed=False,
            )

        if ml_confidence >= 0.35 and ml_category != "Other":
            return CategorizeResponse(
                predictedCategory=ml_category,
                confidence=round(ml_confidence, 4),
                method="sklearn-tfidf-logreg",
                fallbackUsed=False,
            )

        if kw_category:
            return CategorizeResponse(
                predictedCategory=kw_category,
                confidence=0.76,
                method="keyword-baseline-fallback",
                fallbackUsed=True,
            )

        return CategorizeResponse(
            predictedCategory="Other",
            confidence=round(max(ml_confidence, 0.3), 4),
            method="low-confidence-fallback",
            fallbackUsed=True,
        )


categorizer_service = ExpenseCategorizer()
