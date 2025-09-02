import csv
import random
from datetime import datetime, timedelta

# Asset managers for Article 6 and 8 funds
asset_managers_article6 = [
    "BlackRock", "Vanguard", "State Street Global Advisors", "Fidelity Investments",
    "T. Rowe Price", "Capital Group", "PIMCO", "Invesco", "Franklin Templeton",
    "J.P. Morgan Asset Management", "Goldman Sachs Asset Management", "Morgan Stanley Investment Management"
]

asset_managers_article8 = [
    "Amundi", "Legal & General Investment Management", "DWS", "Robeco",
    "UBS Asset Management", "Credit Suisse Asset Management", "BNP Paribas Asset Management",
    "AXA Investment Managers", "Allianz Global Investors", "Schroders", "M&G Investments",
    "Jupiter Asset Management", "Aberdeen Standard Investments", "Pictet Asset Management"
]

# Fund themes for Article 6 (traditional)
themes_article6 = [
    "Traditional Investment", "Index Tracking", "Traditional Fixed Income", "Technology Focus",
    "Traditional Multi-Asset", "Traditional Equity", "Traditional Bond", "Market Cap Weighted"
]

# Fund themes for Article 8 (ESG integration)
themes_article8 = [
    "ESG Integration", "Sustainable Investment", "ESG Leaders", "ESG Index",
    "ESG Bonds", "ESG Equity", "ESG Multi-Asset", "ESG Global", "ESG European"
]

# Investment objectives for Article 6
objectives_article6 = [
    "Generate long-term capital growth through diversified equity investments",
    "Provide market returns through passive investment strategy",
    "Provide stable income through government and corporate bonds",
    "Track the performance of major market indices",
    "Invest in companies across various sectors",
    "Focus on equity markets for growth opportunities",
    "Provide diversified global fixed income exposure",
    "Invest in global equity markets"
]

# Investment objectives for Article 8
objectives_article8 = [
    "Integrate ESG factors into investment decisions while maintaining financial returns",
    "Consider environmental and social factors in investment decisions",
    "Invest in companies with strong ESG performance",
    "Track ESG-focused index performance",
    "Invest in bonds from issuers with strong ESG practices",
    "Focus on companies with strong ESG credentials",
    "Apply ESG criteria across multiple asset classes"
]

def generate_additional_funds():
    funds = []
    
    # Generate 400 Article 6 funds (40%)
    for i in range(400):
        fund = generate_fund("Article 6", i + 1501)
        funds.append(fund)
    
    # Generate 400 Article 8 funds (40%)
    for i in range(400):
        fund = generate_fund("Article 8", i + 1901)
        funds.append(fund)
    
    # Generate 200 additional Article 9 funds (20%)
    for i in range(200):
        fund = generate_fund("Article 9", i + 2301)
        funds.append(fund)
    
    return funds

def generate_fund(article_type, fund_id):
    if article_type == "Article 6":
        asset_manager = random.choice(asset_managers_article6)
        theme = random.choice(themes_article6)
        objective = random.choice(objectives_article6)
        taxonomy_alignment = random.uniform(5, 25)
        esg_focus = ["Low", "Low", "Medium"]
        impact_measurement = "No"
        esg_rating = random.choice(["AA", "AAA", "BBB"])
    elif article_type == "Article 8":
        asset_manager = random.choice(asset_managers_article8)
        theme = random.choice(themes_article8)
        objective = random.choice(objectives_article8)
        taxonomy_alignment = random.uniform(35, 55)
        esg_focus = ["Medium", "Medium", "Medium"]
        impact_measurement = "Yes"
        esg_rating = random.choice(["AA", "AAA", "BBB"])
    else:  # Article 9
        asset_manager = random.choice(asset_managers_article8)
        theme = random.choice([
            "Renewable Energy", "Climate Action", "Social Impact", "Green Bonds",
            "Sustainable Cities", "Biodiversity Conservation", "Circular Economy"
        ])
        objective = random.choice([
            "Generate positive environmental and social impact alongside financial returns",
            "Support the transition to a low-carbon economy",
            "Invest in companies addressing global sustainability challenges",
            "Promote sustainable development goals through targeted investments"
        ])
        taxonomy_alignment = random.uniform(60, 95)
        esg_focus = random.choice([["High", "Medium", "Medium"], ["Medium", "High", "Medium"], ["Medium", "Medium", "High"]])
        impact_measurement = "Yes"
        esg_rating = random.choice(["AA", "AAA", "BBB", "BB"])
    
    # Generate ISIN
    country_codes = ["IE", "LU", "FR", "GB", "US", "CH", "NL", "DE", "SE", "NO", "DK", "FI"]
    country = random.choice(country_codes)
    isin = f"{country}{random.randint(100000000, 999999999)}"
    
    # Generate fund name
    fund_name = f"{asset_manager} {theme} Fund"
    
    # Asset class
    asset_classes = ["Equity", "Fixed Income", "Multi-Asset", "Corporate Bonds", "Government Bonds"]
    asset_class = random.choice(asset_classes)
    
    # Geographic focus
    geographic_focuses = ["Global", "European Union", "United States", "United Kingdom", "Developed Markets", "Emerging Markets"]
    geographic_focus = random.choice(geographic_focuses)
    
    # AUM (in millions EUR)
    aum = random.randint(50, 5000)
    
    # Inception date (between 2017-2024)
    start_date = datetime(2017, 1, 1)
    end_date = datetime(2024, 12, 31)
    inception_date = start_date + timedelta(days=random.randint(0, (end_date - start_date).days))
    
    # Expense ratio
    expense_ratio = round(random.uniform(0.1, 2.5), 2)
    
    # Minimum investment
    min_investment = random.choice([1000, 5000, 10000, 25000, 50000, 100000])
    
    # Currency
    currencies = ["EUR", "USD", "GBP", "CHF", "SEK", "NOK", "DKK"]
    currency = random.choice(currencies)
    
    # Distribution policy
    distribution_policy = random.choice(["Both", "Accumulating", "Distributing"])
    
    # Domicile
    domiciles = ["Ireland", "Luxembourg", "France", "United Kingdom", "United States", "Switzerland", "Netherlands", "Germany"]
    domicile = random.choice(domiciles)
    
    # UCITS compliant
    ucits_compliant = random.choice(["Yes", "No"])
    
    # SDG goals
    sdg_goals = [
        "SDG 8: Decent Work and Economic Growth",
        "SDG 13: Climate Action",
        "SDG 7: Affordable and Clean Energy",
        "SDG 11: Sustainable Cities and Communities",
        "SDG 12: Responsible Consumption and Production"
    ]
    primary_sdg = random.choice(sdg_goals)
    secondary_sdg = random.choice(sdg_goals) if random.random() > 0.5 else ""
    
    return [
        isin,
        fund_name,
        asset_manager,
        asset_class,
        geographic_focus,
        theme,
        objective,
        primary_sdg,
        secondary_sdg,
        round(taxonomy_alignment, 1),
        aum,
        inception_date.strftime("%Y-%m-%d"),
        expense_ratio,
        article_type,
        esg_focus[0],
        esg_focus[1],
        esg_focus[2],
        impact_measurement,
        esg_rating,
        min_investment,
        currency,
        distribution_policy,
        domicile,
        ucits_compliant,
        "2025-07-26",
        "Generated"
    ]

def main():
    # Generate additional funds
    additional_funds = generate_additional_funds()
    
    # Read existing funds
    existing_funds = []
    with open("doc/knowledge/article9_funds_comprehensive_1500_dataset.csv", "r", encoding="utf-8") as f:
        reader = csv.reader(f)
        existing_funds = list(reader)
    
    # Combine existing and additional funds
    all_funds = existing_funds + additional_funds
    
    # Write comprehensive dataset
    with open("doc/knowledge/sfdr_comprehensive_2500_dataset.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerows(all_funds)
    
    print(f"Generated comprehensive dataset with {len(all_funds)-1} funds (including header)")
    print(f"Original funds: {len(existing_funds)-1}")
    print(f"Additional funds: {len(additional_funds)}")
    
    # Count by article type
    article6_count = sum(1 for fund in all_funds[1:] if fund[13] == "Article 6")
    article8_count = sum(1 for fund in all_funds[1:] if fund[13] == "Article 8")
    article9_count = sum(1 for fund in all_funds[1:] if fund[13] == "Article 9")
    
    print(f"Article 6 funds: {article6_count}")
    print(f"Article 8 funds: {article8_count}")
    print(f"Article 9 funds: {article9_count}")

if __name__ == "__main__":
    main()
