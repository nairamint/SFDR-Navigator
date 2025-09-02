-- Random Fund Classifications SQL Insert Statements

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX000000010C',
  'PIMCO Sustainable Materials Government Bonds Fund',
  'PIMCO',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_8',
  0.9446393202533194,
  '{"source":"AI Classification","confidence":0.8232219659846745,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.803Z"}',
  '{"sfdr_article":"ARTICLE_8","taxonomy_alignment":0.9505190062694451,"esg_focus":{"environmental":"Low","social":"Medium","governance":"High"},"primary_sdg":"SDG 13: Climate Action","secondary_sdg":null,"sustainability_theme":"Sustainable Materials","geographic_focus":"Netherlands","asset_class":"Government Bonds"}',
  '{"attested":false,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:39.848Z","review_notes":null}',
  '{"aum_million_eur":44,"inception_date":"2022-11-15","expense_ratio_percent":0.45683384818046846,"third_party_esg_rating":"BB","minimum_investment_eur":10000,"currency":"DKK","distribution_policy":"Both","domicile":"France","ucits_compliant":true,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Pending"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000002X4',
  'Schroders Smart Energy Green Bonds Fund',
  'Schroders',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_9',
  0.9727764398733509,
  '{"source":"AI Classification","confidence":0.7394301163973087,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.860Z"}',
  '{"sfdr_article":"ARTICLE_9","taxonomy_alignment":0.7953703739508002,"esg_focus":{"environmental":"Low","social":"High","governance":"Low"},"primary_sdg":"SDG 13: Climate Action","secondary_sdg":null,"sustainability_theme":"Smart Energy","geographic_focus":"United Kingdom","asset_class":"Green Bonds"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:39.860Z","review_notes":"Manual review completed"}',
  '{"aum_million_eur":3296,"inception_date":"2021-09-03","expense_ratio_percent":1.3804910610082777,"third_party_esg_rating":"C","minimum_investment_eur":5000,"currency":"NOK","distribution_policy":"Both","domicile":"France","ucits_compliant":false,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000003X9',
  'Franklin Templeton Financial Inclusion Fixed Income Fund',
  'Franklin Templeton',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_6',
  0.7237679562506183,
  '{"source":"AI Classification","confidence":0.9152908780889103,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.869Z"}',
  '{"sfdr_article":"ARTICLE_6","taxonomy_alignment":0.7988612586123468,"esg_focus":{"environmental":"Low","social":"Medium","governance":"High"},"primary_sdg":"SDG 9: Industry, Innovation and Infrastructure","secondary_sdg":"SDG 16: Peace, Justice and Strong Institutions","sustainability_theme":"Financial Inclusion","geographic_focus":"Emerging Markets","asset_class":"Fixed Income"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:39.869Z","review_notes":null}',
  '{"aum_million_eur":2536,"inception_date":"2025-05-25","expense_ratio_percent":0.1544260830663914,"third_party_esg_rating":"B","minimum_investment_eur":1000,"currency":"SEK","distribution_policy":"Accumulating","domicile":"United Kingdom","ucits_compliant":false,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX0000000402',
  'Vanguard Group Biodiversity Conservation Green Bonds Fund',
  'Vanguard Group',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_9',
  0.917767285194178,
  '{"source":"AI Classification","confidence":0.9330660642796869,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.883Z"}',
  '{"sfdr_article":"ARTICLE_9","taxonomy_alignment":0.7198342419232447,"esg_focus":{"environmental":"Low","social":"Medium","governance":"Medium"},"primary_sdg":"SDG 5: Gender Equality","secondary_sdg":"SDG 17: Partnerships for the Goals","sustainability_theme":"Biodiversity Conservation","geographic_focus":"Emerging Markets","asset_class":"Green Bonds"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:39.883Z","review_notes":null}',
  '{"aum_million_eur":2943,"inception_date":"2023-04-06","expense_ratio_percent":0.6524076632679944,"third_party_esg_rating":"A","minimum_investment_eur":25000,"currency":"SEK","distribution_policy":"Both","domicile":"France","ucits_compliant":false,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000005PD',
  'Janus Henderson Investors Data Privacy Multi-Asset Fund',
  'Janus Henderson Investors',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_9',
  0.8206914337014999,
  '{"source":"AI Classification","confidence":0.7809797441866402,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.887Z"}',
  '{"sfdr_article":"ARTICLE_9","taxonomy_alignment":0.6952218590464738,"esg_focus":{"environmental":"Low","social":"Medium","governance":"Low"},"primary_sdg":"SDG 15: Life on Land","secondary_sdg":"SDG 16: Peace, Justice and Strong Institutions","sustainability_theme":"Data Privacy","geographic_focus":"Latin America","asset_class":"Multi-Asset"}',
  '{"attested":true,"attested_by":"ai_system","attested_at":"2025-09-02T18:32:39.887Z","review_notes":"Manual review completed"}',
  '{"aum_million_eur":638,"inception_date":"2022-05-20","expense_ratio_percent":1.544470212555383,"third_party_esg_rating":"B","minimum_investment_eur":10000,"currency":"SEK","distribution_policy":"Accumulating","domicile":"France","ucits_compliant":false,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX000000069V',
  'Allianz Global Investors Human Rights Real Estate Fund',
  'Allianz Global Investors',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_6',
  0.8375832051434635,
  '{"source":"AI Classification","confidence":0.7400414135146305,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.892Z"}',
  '{"sfdr_article":"ARTICLE_6","taxonomy_alignment":0.6906301701997103,"esg_focus":{"environmental":"High","social":"High","governance":"Medium"},"primary_sdg":"SDG 8: Decent Work and Economic Growth","secondary_sdg":null,"sustainability_theme":"Human Rights","geographic_focus":"Japan","asset_class":"Real Estate"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:39.892Z","review_notes":null}',
  '{"aum_million_eur":813,"inception_date":"2023-03-22","expense_ratio_percent":0.64935409402173,"third_party_esg_rating":"A","minimum_investment_eur":50000,"currency":"CHF","distribution_policy":"Distributing","domicile":"United Kingdom","ucits_compliant":false,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000007K8',
  'Franklin Templeton Education Equity Fixed Income Fund',
  'Franklin Templeton',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_9',
  0.8074408763428428,
  '{"source":"AI Classification","confidence":0.9729277033284348,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.911Z"}',
  '{"sfdr_article":"ARTICLE_9","taxonomy_alignment":0.8764488227011489,"esg_focus":{"environmental":"Medium","social":"Medium","governance":"Low"},"primary_sdg":"SDG 9: Industry, Innovation and Infrastructure","secondary_sdg":"SDG 1: No Poverty","sustainability_theme":"Education Equity","geographic_focus":"Nordic Countries","asset_class":"Fixed Income"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:39.912Z","review_notes":null}',
  '{"aum_million_eur":4649,"inception_date":"2022-05-01","expense_ratio_percent":1.6663691897639255,"third_party_esg_rating":"BB","minimum_investment_eur":1000,"currency":"GBP","distribution_policy":"Accumulating","domicile":"Ireland","ucits_compliant":true,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX000000084P',
  'PIMCO Cybersecurity Social Bonds Fund',
  'PIMCO',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_8',
  0.8194583218129942,
  '{"source":"AI Classification","confidence":0.7283580434405558,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.916Z"}',
  '{"sfdr_article":"ARTICLE_8","taxonomy_alignment":0.6842380181269881,"esg_focus":{"environmental":"High","social":"Medium","governance":"Medium"},"primary_sdg":"SDG 14: Life Below Water","secondary_sdg":"SDG 3: Good Health and Well-being","sustainability_theme":"Cybersecurity","geographic_focus":"Emerging Markets","asset_class":"Social Bonds"}',
  '{"attested":false,"attested_by":"ai_system","attested_at":"2025-09-02T18:32:39.916Z","review_notes":null}',
  '{"aum_million_eur":2665,"inception_date":"2022-08-03","expense_ratio_percent":0.7718712597733884,"third_party_esg_rating":"C","minimum_investment_eur":50000,"currency":"CHF","distribution_policy":"Both","domicile":"Switzerland","ucits_compliant":true,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000009K2',
  'Franklin Templeton Net Zero Alternative Investments Fund',
  'Franklin Templeton',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_6',
  0.7585377158708583,
  '{"source":"AI Classification","confidence":0.8453554589612321,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.942Z"}',
  '{"sfdr_article":"ARTICLE_6","taxonomy_alignment":0.8786257266362076,"esg_focus":{"environmental":"Low","social":"Low","governance":"Medium"},"primary_sdg":"SDG 7: Affordable and Clean Energy","secondary_sdg":null,"sustainability_theme":"Net Zero","geographic_focus":"Global","asset_class":"Alternative Investments"}',
  '{"attested":true,"attested_by":"ai_system","attested_at":"2025-09-02T18:32:39.942Z","review_notes":null}',
  '{"aum_million_eur":4116,"inception_date":"2022-12-15","expense_ratio_percent":0.9346217159627196,"third_party_esg_rating":"AA","minimum_investment_eur":50000,"currency":"DKK","distribution_policy":"Distributing","domicile":"United Kingdom","ucits_compliant":true,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX0000001095',
  'Vanguard Group Financial Inclusion Government Bonds Fund',
  'Vanguard Group',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_9',
  0.803005633459889,
  '{"source":"AI Classification","confidence":0.9002615021906303,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.962Z"}',
  '{"sfdr_article":"ARTICLE_9","taxonomy_alignment":0.6464698733265523,"esg_focus":{"environmental":"Low","social":"High","governance":"High"},"primary_sdg":"SDG 2: Zero Hunger","secondary_sdg":"SDG 10: Reduced Inequalities","sustainability_theme":"Financial Inclusion","geographic_focus":"Africa","asset_class":"Government Bonds"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:39.962Z","review_notes":null}',
  '{"aum_million_eur":3074,"inception_date":"2024-01-31","expense_ratio_percent":0.7534759086542592,"third_party_esg_rating":"CC","minimum_investment_eur":1000,"currency":"EUR","distribution_policy":"Distributing","domicile":"United States","ucits_compliant":false,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Pending"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX000000117M',
  'Goldman Sachs Asset Management Sustainable Materials Government Bonds Fund',
  'Goldman Sachs Asset Management',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_6',
  0.8140629293332243,
  '{"source":"AI Classification","confidence":0.7048155071018092,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:39.977Z"}',
  '{"sfdr_article":"ARTICLE_6","taxonomy_alignment":0.8137258018414186,"esg_focus":{"environmental":"Medium","social":"Low","governance":"Medium"},"primary_sdg":"SDG 17: Partnerships for the Goals","secondary_sdg":null,"sustainability_theme":"Sustainable Materials","geographic_focus":"China","asset_class":"Government Bonds"}',
  '{"attested":true,"attested_by":"ai_system","attested_at":"2025-09-02T18:32:39.977Z","review_notes":null}',
  '{"aum_million_eur":2861,"inception_date":"2022-05-02","expense_ratio_percent":1.68205674627654,"third_party_esg_rating":"AAA","minimum_investment_eur":10000,"currency":"USD","distribution_policy":"Both","domicile":"France","ucits_compliant":true,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000012NW',
  'Invesco Decarbonization Emerging Market Debt Fund',
  'Invesco',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_8',
  0.958972683439004,
  '{"source":"AI Classification","confidence":0.8091282355722803,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.077Z"}',
  '{"sfdr_article":"ARTICLE_8","taxonomy_alignment":0.720914449636439,"esg_focus":{"environmental":"High","social":"High","governance":"Medium"},"primary_sdg":"SDG 15: Life on Land","secondary_sdg":"SDG 3: Good Health and Well-being","sustainability_theme":"Decarbonization","geographic_focus":"Global","asset_class":"Emerging Market Debt"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:40.077Z","review_notes":"Manual review completed"}',
  '{"aum_million_eur":1991,"inception_date":"2025-06-11","expense_ratio_percent":0.8718584649464648,"third_party_esg_rating":"CC","minimum_investment_eur":5000,"currency":"DKK","distribution_policy":"Both","domicile":"Luxembourg","ucits_compliant":false,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000013YS',
  'Fidelity Investments Food Security Private Equity Fund',
  'Fidelity Investments',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_6',
  0.7582927823717166,
  '{"source":"AI Classification","confidence":0.907796952126845,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.143Z"}',
  '{"sfdr_article":"ARTICLE_6","taxonomy_alignment":0.8132892624349528,"esg_focus":{"environmental":"High","social":"Low","governance":"Medium"},"primary_sdg":"SDG 1: No Poverty","secondary_sdg":null,"sustainability_theme":"Food Security","geographic_focus":"Netherlands","asset_class":"Private Equity"}',
  '{"attested":true,"attested_by":"ai_system","attested_at":"2025-09-02T18:32:40.144Z","review_notes":null}',
  '{"aum_million_eur":10,"inception_date":"2024-10-09","expense_ratio_percent":1.2561121326187128,"third_party_esg_rating":"B","minimum_investment_eur":5000,"currency":"USD","distribution_policy":"Both","domicile":"Switzerland","ucits_compliant":true,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Pending"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000014WP',
  'T. Rowe Price Air Quality Equity Fund',
  'T. Rowe Price',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_9',
  0.8669356943068945,
  '{"source":"AI Classification","confidence":0.924637904807522,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.240Z"}',
  '{"sfdr_article":"ARTICLE_9","taxonomy_alignment":0.9329806277243662,"esg_focus":{"environmental":"High","social":"Medium","governance":"Low"},"primary_sdg":"SDG 17: Partnerships for the Goals","secondary_sdg":null,"sustainability_theme":"Air Quality","geographic_focus":"Nordic Countries","asset_class":"Equity"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:40.241Z","review_notes":"Manual review completed"}',
  '{"aum_million_eur":1674,"inception_date":"2020-10-05","expense_ratio_percent":1.7370531312876896,"third_party_esg_rating":"CCC","minimum_investment_eur":100000,"currency":"GBP","distribution_policy":"Both","domicile":"United Kingdom","ucits_compliant":false,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000015II',
  'Allianz Global Investors Waste Management Equity Fund',
  'Allianz Global Investors',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_8',
  0.9902549816626101,
  '{"source":"AI Classification","confidence":0.9770109142913583,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.407Z"}',
  '{"sfdr_article":"ARTICLE_8","taxonomy_alignment":0.9151014719892665,"esg_focus":{"environmental":"Medium","social":"Medium","governance":"High"},"primary_sdg":"SDG 14: Life Below Water","secondary_sdg":"SDG 9: Industry, Innovation and Infrastructure","sustainability_theme":"Waste Management","geographic_focus":"Developed Markets","asset_class":"Equity"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:40.407Z","review_notes":null}',
  '{"aum_million_eur":4709,"inception_date":"2025-06-27","expense_ratio_percent":1.2487110655822193,"third_party_esg_rating":"CC","minimum_investment_eur":25000,"currency":"GBP","distribution_policy":"Accumulating","domicile":"Luxembourg","ucits_compliant":false,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000016R2',
  'BlackRock Asset Management Sustainable Materials Multi-Asset Fund',
  'BlackRock Asset Management',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_8',
  0.8434920563673025,
  '{"source":"AI Classification","confidence":0.8326440479569646,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.573Z"}',
  '{"sfdr_article":"ARTICLE_8","taxonomy_alignment":0.990058133542891,"esg_focus":{"environmental":"High","social":"High","governance":"High"},"primary_sdg":"SDG 11: Sustainable Cities and Communities","secondary_sdg":null,"sustainability_theme":"Sustainable Materials","geographic_focus":"France","asset_class":"Multi-Asset"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:40.573Z","review_notes":null}',
  '{"aum_million_eur":766,"inception_date":"2021-06-28","expense_ratio_percent":1.9111303070031203,"third_party_esg_rating":"B","minimum_investment_eur":50000,"currency":"DKK","distribution_policy":"Distributing","domicile":"Switzerland","ucits_compliant":true,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX000000170I',
  'Invesco Renewable Energy Equity Fund',
  'Invesco',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_9',
  0.9560745615780138,
  '{"source":"AI Classification","confidence":0.7499059722280371,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.610Z"}',
  '{"sfdr_article":"ARTICLE_9","taxonomy_alignment":0.9728280601194712,"esg_focus":{"environmental":"High","social":"Medium","governance":"High"},"primary_sdg":"SDG 15: Life on Land","secondary_sdg":"SDG 14: Life Below Water","sustainability_theme":"Renewable Energy","geographic_focus":"Middle East","asset_class":"Equity"}',
  '{"attested":true,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:40.610Z","review_notes":null}',
  '{"aum_million_eur":1207,"inception_date":"2024-12-08","expense_ratio_percent":1.410132920146605,"third_party_esg_rating":"A","minimum_investment_eur":5000,"currency":"GBP","distribution_policy":"Distributing","domicile":"United States","ucits_compliant":true,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000018V9',
  'Allianz Global Investors Waste Management Social Bonds Fund',
  'Allianz Global Investors',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_8',
  0.7945415253959838,
  '{"source":"AI Classification","confidence":0.826216611574972,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.752Z"}',
  '{"sfdr_article":"ARTICLE_8","taxonomy_alignment":0.7501080682568071,"esg_focus":{"environmental":"Medium","social":"Medium","governance":"Medium"},"primary_sdg":"SDG 4: Quality Education","secondary_sdg":"SDG 9: Industry, Innovation and Infrastructure","sustainability_theme":"Waste Management","geographic_focus":"Nordic Countries","asset_class":"Social Bonds"}',
  '{"attested":true,"attested_by":"ai_system","attested_at":"2025-09-02T18:32:40.752Z","review_notes":null}',
  '{"aum_million_eur":1871,"inception_date":"2025-02-10","expense_ratio_percent":0.7105923780736755,"third_party_esg_rating":"B","minimum_investment_eur":50000,"currency":"GBP","distribution_policy":"Accumulating","domicile":"Luxembourg","ucits_compliant":false,"impact_measurement":true,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX000000190W',
  'M&G Investment Management Climate Action Government Bonds Fund',
  'M&G Investment Management',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_6',
  0.8342341511746445,
  '{"source":"AI Classification","confidence":0.8084451133883981,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:40.864Z"}',
  '{"sfdr_article":"ARTICLE_6","taxonomy_alignment":0.8872630405886801,"esg_focus":{"environmental":"Low","social":"Low","governance":"High"},"primary_sdg":"SDG 10: Reduced Inequalities","secondary_sdg":null,"sustainability_theme":"Climate Action","geographic_focus":"Netherlands","asset_class":"Government Bonds"}',
  '{"attested":false,"attested_by":"compliance_officer","attested_at":"2025-09-02T18:32:40.864Z","review_notes":null}',
  '{"aum_million_eur":2710,"inception_date":"2025-08-30","expense_ratio_percent":0.5043850246527198,"third_party_esg_rating":"AA","minimum_investment_eur":10000,"currency":"DKK","distribution_policy":"Accumulating","domicile":"United States","ucits_compliant":true,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

INSERT INTO funds (
  isin, name, manager, tenant_id, classification_type, classification_confidence,
  classification_evidence, regulatory_compliance, human_attestation, metadata
) VALUES (
  'XX00000020Q7',
  'Vanguard Group Circular Economy Corporate Bonds Fund',
  'Vanguard Group',
  '550e8400-e29b-41d4-a716-446655440000',
  'SFDR_ARTICLE_8',
  0.8296985670032782,
  '{"source":"AI Classification","confidence":0.7641369633750048,"methodology":"Machine Learning Model v2.1","features":["fund_name","investment_objective","sustainability_theme"],"timestamp":"2025-09-02T18:32:41.031Z"}',
  '{"sfdr_article":"ARTICLE_8","taxonomy_alignment":0.8809774837955464,"esg_focus":{"environmental":"High","social":"High","governance":"High"},"primary_sdg":"SDG 2: Zero Hunger","secondary_sdg":"SDG 4: Quality Education","sustainability_theme":"Circular Economy","geographic_focus":"France","asset_class":"Corporate Bonds"}',
  '{"attested":false,"attested_by":"ai_system","attested_at":"2025-09-02T18:32:41.031Z","review_notes":"Manual review completed"}',
  '{"aum_million_eur":3888,"inception_date":"2022-01-02","expense_ratio_percent":0.5487724937866284,"third_party_esg_rating":"CC","minimum_investment_eur":25000,"currency":"GBP","distribution_policy":"Distributing","domicile":"Luxembourg","ucits_compliant":true,"impact_measurement":false,"data_collection_date":"2025-09-02","validation_status":"Validated"}'
);

