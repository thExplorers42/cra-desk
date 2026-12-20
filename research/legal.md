# CRA legal ground truth for CRA Desk

Research date: **21 December 2026**. All quotes are copied verbatim from the sources named under each one. Article and recital numbers refer to the official text unless stated otherwise.

## 0. Sources and method

| Short name | What it is | URL | Date / version |
|---|---|---|---|
| **CRA** | Regulation (EU) 2024/2847 (Cyber Resilience Act), official English text, OJ L series | https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ:L_202402847 (ELI: https://eur-lex.europa.eu/eli/reg/2024/2847/oj/eng) | OJ L, 2024/2847, 20.11.2024; adopted 23 October 2024 |
| **DelReg 2026/881** | Commission Delegated Regulation (EU) 2026/881 on delaying the dissemination of notifications (Art 14(9) CRA) | https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32026R0881 | adopted 11 Dec 2025, OJ L 20.4.2026 |
| **Guidance** | Commission guidance on the application of the CRA, C/2026/6013 (non-binding) | https://ec.europa.eu/newsroom/dae/redirection/document/131455 (ELI: http://data.europa.eu/eli/C/2026/6013/oj) | OJ C, 17.11.2026 (ENISA calls the document approved on 27 July 2026 "C(2026) 5252") |
| **Commission FAQ** | "FAQs on the Cyber Resilience Act" (Commission services, not an official Commission position) | https://ec.europa.eu/newsroom/dae/redirection/document/122331 (listed at https://digital-strategy.ec.europa.eu/en/library/cyber-resilience-act-implementation-frequently-asked-questions) | Version 1.4, 04/09/2026 |
| **EC reporting page** | Commission "Cyber Resilience Act - Reporting obligations" | https://digital-strategy.ec.europa.eu/en/policies/cra-reporting | read 21 Dec 2026 |
| **ENISA SRP page** | ENISA Single Reporting Platform page | https://www.enisa.europa.eu/topics/product-security/vulnerability-services/eu-incident-response-and-cyber-crisis-management/single-reporting-platform-srp | read 21 Dec 2026 (mentions SRP v1.6 from 15 Dec 2026) |
| **ENISA SRP FAQ** | ENISA SRP FAQ | https://www.enisa.europa.eu/topics/product-security/vulnerability-services/eu-incident-response-and-cyber-crisis-management/single-reporting-platform-srp/frequently-asked-questions | "Updated: 17 November 2026" |
| **SRP Glossary** | ENISA field-by-field glossary of SRP notification fields | https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-glossary2 | "Version 1.7. Last update: 27 November 2026" |
| **EUVD API doc** | ENISA EUVD API documentation | https://euvd.enisa.europa.eu/apidoc | read 21 Dec 2026 |

The CRA text was downloaded from EUR-Lex as HTML and converted to plain text; every CRA blockquote below was checked by script as an exact substring of that text.

---

## 1. Scope (Art 2) and exclusions

> 1. This Regulation applies to products with digital elements made available on the market, the intended purpose or reasonably foreseeable use of which includes a direct or indirect logical or physical data connection to a device or network.

Source: CRA, Art 2(1).

> 2. This Regulation does not apply to products with digital elements to which the following Union legal acts apply:
> (a) Regulation (EU) 2017/745;
> (b) Regulation (EU) 2017/746;
> (c) Regulation (EU) 2019/2144.

Source: CRA, Art 2(2). In order, these are medical devices, in vitro diagnostic medical devices, and vehicle type-approval (Recitals 25 and 27, quoted below).

> 3. This Regulation does not apply to products with digital elements that have been certified in accordance with Regulation (EU) 2018/1139.

Source: CRA, Art 2(3). This is civil aviation (Recital 27).

> 4. This Regulation does not apply to equipment that falls within the scope of Directive 2014/90/EU of the European Parliament and of the Council (36).

Source: CRA, Art 2(4). Footnote (36) of the CRA reads: "Directive 2014/90/EU of the European Parliament and of the Council of 23 July 2014 on marine equipment and repealing Council Directive 96/98/EC (OJ L 257, 28.8.2014, p. 146)."

> 5. The application of this Regulation to products with digital elements covered by other Union rules laying down requirements that address all or some of the risks covered by the essential cybersecurity requirements set out in Annex I may be limited or excluded where:
> (a) such limitation or exclusion is consistent with the overall regulatory framework that applies to those products; and
> (b) the sectoral rules achieve the same or a higher level of protection as that provided for by this Regulation.

Source: CRA, Art 2(5).

> 6. This Regulation does not apply to spare parts that are made available on the market to replace identical components in products with digital elements and that are manufactured according to the same specifications as the components that they are intended to replace.

Source: CRA, Art 2(6).

> 7. This Regulation does not apply to products with digital elements developed or modified exclusively for national security or defence purposes or to products specifically designed to process classified information.

Source: CRA, Art 2(7).

> 8. The obligations laid down in this Regulation shall not entail the supply of information the disclosure of which would be contrary to the essential interests of Member States’ national security, public security or defence.

Source: CRA, Art 2(8).

Related recitals:

> Regulation (EU) 2017/745 of the European Parliament and of the Council (9) lays down rules on medical devices and Regulation (EU) 2017/746 of the European Parliament and of the Council (10) lays down rules on in vitro diagnostic medical devices.

Source: CRA, Recital 25 (first sentence).

> Products with digital elements to which Regulation (EU) 2019/2144 applies and products certified in accordance with Regulation (EU) 2018/1139 should not therefore be subject to the essential cybersecurity requirements and conformity assessment procedures set out in this Regulation.

Source: CRA, Recital 27 (last sentence). Recital 27 names Regulation (EU) 2019/2144 as covering "the type-approval of vehicles" and Regulation (EU) 2018/1139 as covering "the area of aviation".

> Directive (EU) 2022/2555 applies to cloud computing services and cloud service models, such as Software as a Service (SaaS), Platform as a Service (PaaS) or Infrastructure as a Service (IaaS).

Source: CRA, Recital 12. Pure SaaS falls under NIS2, not the CRA, unless it is a "remote data processing" solution of a product (Art 3(2), Recitals 11 and 12).

---

## 2. Definitions (Art 3)

All quotes are from CRA, Art 3, with the point number shown.

- **(1) product with digital elements**
  > ‘product with digital elements’ means a software or hardware product and its remote data processing solutions, including software or hardware components being placed on the market separately;
- **(2) remote data processing**
  > ‘remote data processing’ means data processing at a distance for which the software is designed and developed by the manufacturer, or under the responsibility of the manufacturer, and the absence of which would prevent the product with digital elements from performing one of its functions;
- **(6) component**
  > ‘component’ means software or hardware intended for integration into an electronic information system;
- **(13) manufacturer**
  > ‘manufacturer’ means a natural or legal person who develops or manufactures products with digital elements or has products with digital elements designed, developed or manufactured, and markets them under its name or trademark, whether for payment, monetisation or free of charge;
- **(14) open-source software steward**
  > ‘open-source software steward’ means a legal person, other than a manufacturer, that has the purpose or objective of systematically providing support on a sustained basis for the development of specific products with digital elements, qualifying as free and open-source software and intended for commercial activities, and that ensures the viability of those products;
- **(20) support period**
  > ‘support period’ means the period during which a manufacturer is required to ensure that vulnerabilities of a product with digital elements are handled effectively and in accordance with the essential cybersecurity requirements set out in Part II of Annex I;
- **(21) placing on the market**
  > ‘placing on the market’ means the first making available of a product with digital elements on the Union market;
- **(22) making available on the market**
  > ‘making available on the market’ means the supply of a product with digital elements for distribution or use on the Union market in the course of a commercial activity, whether in return for payment or free of charge;
- **(30) substantial modification**
  > ‘substantial modification’ means a change to the product with digital elements following its placing on the market, which affects the compliance of the product with digital elements with the essential cybersecurity requirements set out in Part I of Annex I or which results in a modification to the intended purpose for which the product with digital elements has been assessed;
- **(39) software bill of materials**
  > ‘software bill of materials’ means a formal record containing details and supply chain relationships of components included in the software elements of a product with digital elements;
- **(40) vulnerability**
  > ‘vulnerability’ means a weakness, susceptibility or flaw of a product with digital elements that can be exploited by a cyber threat;
- **(41) exploitable vulnerability**
  > ‘exploitable vulnerability’ means a vulnerability that has the potential to be effectively used by an adversary under practical operational conditions;
- **(42) actively exploited vulnerability**
  > ‘actively exploited vulnerability’ means a vulnerability for which there is reliable evidence that a malicious actor has exploited it in a system without permission of the system owner;
- **(43) incident**
  > ‘incident’ means an incident as defined in Article 6, point (6), of Directive (EU) 2022/2555;
- **(44) incident having an impact on the security of the product with digital elements**
  > ‘incident having an impact on the security of the product with digital elements’ means an incident that negatively affects or is capable of negatively affecting the ability of a product with digital elements to protect the availability, authenticity, integrity or confidentiality of data or functions;
- **(45) near miss**
  > ‘near miss’ means a near miss as defined in Article 6, point (5), of Directive (EU) 2022/2555;
- **(48) free and open-source software**
  > ‘free and open-source software’ means software the source code of which is openly shared and which is made available under a free and open-source licence which provides for all rights to make it freely accessible, usable, modifiable and redistributable;
- **(51) CSIRT designated as coordinator**
  > ‘CSIRT designated as coordinator’ means a CSIRT designated as coordinator pursuant to Article 12(1) of Directive (EU) 2022/2555.

**Not defined in Art 3** (checked against the full list, points 1 to 51):

- **"Severe incident"**: there is no Art 3 definition. Severity is set by **Art 14(5)** (quoted in section 4).
- **"Single reporting platform"**: there is no Art 3 definition. It is established by **Art 16(1)** (quoted in section 5).
- **"Security update"**: there is no Art 3 definition. The term is used in Art 13(9) and Annex I Part II points (2), (4), (7) and (8).
- **"Becoming aware"**: there is no definition in the Articles or in any recital. The Commission Guidance covers it (section 10).

---

## 3. Art 13: manufacturer obligations relevant to vulnerability handling

> 3. The cybersecurity risk assessment shall be documented and updated as appropriate during a support period to be determined in accordance with paragraph 8 of this Article.

Source: CRA, Art 13(3), first sentence.

> 5. For the purpose of complying with paragraph 1, manufacturers shall exercise due diligence when integrating components sourced from third parties so that those components do not compromise the cybersecurity of the product with digital elements, including when integrating components of free and open-source software that have not been made available on the market in the course of a commercial activity.

Source: CRA, Art 13(5). This is due diligence on third-party components.

> 6. Manufacturers shall, upon identifying a vulnerability in a component, including in an open source-component, which is integrated in the product with digital elements report the vulnerability to the person or entity manufacturing or maintaining the component, and address and remediate the vulnerability in accordance with the vulnerability handling requirements set out in Part II of Annex I. Where manufacturers have developed a software or hardware modification to address the vulnerability in that component, they shall share the relevant code or documentation with the person or entity manufacturing or maintaining the component, where appropriate in a machine-readable format.

Source: CRA, Art 13(6). This is upstream reporting to the component maintainer. Note the official text spells it "open source-component".

> 7. The manufacturers shall systematically document, in a manner that is proportionate to the nature and the cybersecurity risks, relevant cybersecurity aspects concerning the products with digital elements, including vulnerabilities of which they become aware and any relevant information provided by third parties, and shall, where applicable, update the cybersecurity risk assessment of the products.

Source: CRA, Art 13(7). This is the documentation of the vulnerabilities a manufacturer becomes aware of.

> 8. Manufacturers shall ensure, when placing a product with digital elements on the market, and for the support period, that vulnerabilities of that product, including its components, are handled effectively and in accordance with the essential cybersecurity requirements set out in Part II of Annex I.

Source: CRA, Art 13(8), first subparagraph. This is vulnerability handling during the support period.

> Without prejudice to the second subparagraph, the support period shall be at least five years. Where the product with digital elements is expected to be in use for less than five years, the support period shall correspond to the expected use time.

Source: CRA, Art 13(8), third subparagraph.

> Manufacturers shall include the information that was taken into account to determine the support period of a product with digital elements in the technical documentation as set out in Annex VII.

Source: CRA, Art 13(8), fifth subparagraph.

> Manufacturers shall have appropriate policies and procedures, including coordinated vulnerability disclosure policies, referred to in Part II, point (5), of Annex I to process and remediate potential vulnerabilities in the product with digital elements reported from internal or external sources.

Source: CRA, Art 13(8), sixth subparagraph.

> 9. Manufacturers shall ensure that each security update, as referred to in Part II, point (8), of Annex I, which has been made available to users during the support period, remains available after it has been issued for a minimum of 10 years or for the remainder of the support period, whichever is longer.

Source: CRA, Art 13(9).

> 13. Manufacturers shall keep the technical documentation and the EU declaration of conformity at the disposal of the market surveillance authorities for at least 10 years after the product with digital elements has been placed on the market or for the support period, whichever is longer.

Source: CRA, Art 13(13). This is keeping the technical documentation.

> 17. For the purposes of this Regulation, manufacturers shall designate a single point of contact to enable users to communicate directly and rapidly with them, including in order to facilitate reporting on vulnerabilities of the product with digital elements.
>
> Manufacturers shall ensure that the single point of contact is easily identifiable by the users. They shall also include the single point of contact in the information and instructions to the user set out in Annex II.
>
> The single point of contact shall allow users to choose their preferred means of communication and shall not limit such means to automated tools.

Source: CRA, Art 13(17).

> 19. Manufacturers shall ensure that the end date of the support period referred to in paragraph 8, including at least the month and the year, is clearly and understandably specified at the time of purchase in an easily accessible manner and, where applicable, on the product with digital elements, its packaging or by digital means.

Source: CRA, Art 13(19), first subparagraph.

> 23. A manufacturer that ceases its operations and, as a result, is not able to comply with this Regulation shall inform, before the cessation of operations takes effect, the relevant market surveillance authorities as well as, by any means available and to the extent possible, the users of the relevant products with digital elements placed on the market, of the impending cessation of operations.

Source: CRA, Art 13(23). This is the only "ceases operations" provision. It sits in Art 13, not Art 14, and it is addressed to **market surveillance authorities and users**, not to the CSIRT or ENISA.

> 24. The Commission may, by means of implementing acts taking into account European or international standards and best practices, specify the format and elements of the software bill of materials referred to in Part II, point (1), of Annex I.

Source: CRA, Art 13(24), first sentence.

---

## 4. Art 14 in full: reporting obligations of manufacturers

Source for everything in this section: CRA, Art 14 (verbatim, all paragraphs).

> Article 14
> Reporting obligations of manufacturers
>
> 1. A manufacturer shall notify any actively exploited vulnerability contained in the product with digital elements that it becomes aware of simultaneously to the CSIRT designated as coordinator, in accordance with paragraph 7 of this Article, and to ENISA. The manufacturer shall notify that actively exploited vulnerability via the single reporting platform established pursuant to Article 16.
>
> 2. For the purposes of the notification referred to in paragraph 1, the manufacturer shall submit:
>
> (a) an early warning notification of an actively exploited vulnerability, without undue delay and in any event within 24 hours of the manufacturer becoming aware of it, indicating, where applicable, the Member States on the territory of which the manufacturer is aware that their product with digital elements has been made available;
>
> (b) unless the relevant information has already been provided, a vulnerability notification, without undue delay and in any event within 72 hours of the manufacturer becoming aware of the actively exploited vulnerability, which shall provide general information, as available, about the product with digital elements concerned, the general nature of the exploit and of the vulnerability concerned as well as any corrective or mitigating measures taken, and corrective or mitigating measures that users can take, and which shall also indicate, where applicable, how sensitive the manufacturer considers the notified information to be;
>
> (c) unless the relevant information has already been provided, a final report, no later than 14 days after a corrective or mitigating measure is available, including at least the following:
>
> (i) a description of the vulnerability, including its severity and impact;
>
> (ii) where available, information concerning any malicious actor that has exploited or that is exploiting the vulnerability;
>
> (iii) details about the security update or other corrective measures that have been made available to remedy the vulnerability.
>
> 3. A manufacturer shall notify any severe incident having an impact on the security of the product with digital elements that it becomes aware of simultaneously to the CSIRT designated as coordinator, in accordance with paragraph 7 of this Article, and to ENISA. The manufacturer shall notify that incident via the single reporting platform established pursuant to Article 16.
>
> 4. For the purposes of the notification referred to in paragraph 3, the manufacturer shall submit:
>
> (a) an early warning notification of a severe incident having an impact on the security of the product with digital elements, without undue delay and in any event within 24 hours of the manufacturer becoming aware of it, including at least whether the incident is suspected of being caused by unlawful or malicious acts, which shall also indicate, where applicable, the Member States on the territory of which the manufacturer is aware that their product with digital elements has been made available;
>
> (b) unless the relevant information has already been provided, an incident notification, without undue delay and in any event within 72 hours of the manufacturer becoming aware of the incident, which shall provide general information, where available, about the nature of the incident, an initial assessment of the incident, as well as any corrective or mitigating measures taken, and corrective or mitigating measures that users can take, and which shall also indicate, where applicable, how sensitive the manufacturer considers the notified information to be;
>
> (c) unless the relevant information has already been provided, a final report, within one month after the submission of the incident notification under point (b), including at least the following:
>
> (i) a detailed description of the incident, including its severity and impact;
>
> (ii) the type of threat or root cause that is likely to have triggered the incident;
>
> (iii) applied and ongoing mitigation measures.
>
> 5. For the purposes of paragraph 3, an incident having an impact on the security of the product with digital elements shall be considered to be severe where:
>
> (a) it negatively affects or is capable of negatively affecting the ability of a product with digital elements to protect the availability, authenticity, integrity or confidentiality of sensitive or important data or functions; or
>
> (b) it has led or is capable of leading to the introduction or execution of malicious code in a product with digital elements or in the network and information systems of a user of the product with digital elements.
>
> 6. Where necessary, the CSIRT designated as coordinator initially receiving the notification may request manufacturers to provide an intermediate report on relevant status updates about the actively exploited vulnerability or severe incident having an impact on the security of the product with digital elements.
>
> 7. The notifications referred to in paragraphs 1 and 3 of this Article shall be submitted via the single reporting platform referred to in Article 16 using one of the electronic notification end-points referred to in Article 16(1). The notification shall be submitted using the electronic notification end-point of the CSIRT designated as coordinator of the Member State where the manufacturers have their main establishment in the Union and shall be simultaneously accessible to ENISA.
>
> For the purposes of this Regulation, a manufacturer shall be considered to have its main establishment in the Union in the Member State where the decisions related to the cybersecurity of its products with digital elements are predominantly taken. If such a Member State cannot be determined, the main establishment shall be considered to be in the Member State where the manufacturer concerned has the establishment with the highest number of employees in the Union.
>
> Where a manufacturer has no main establishment in the Union, it shall submit the notifications referred to in paragraphs 1 and 3 using the electronic notification end-point of the CSIRT designated as coordinator in the Member State determined pursuant to the following order and based on the information available to the manufacturer:
>
> (a) the Member State in which the authorised representative acting on behalf of the manufacturer for the highest number of products with digital elements of that manufacturer is established;
>
> (b) the Member State in which the importer placing on the market the highest number of products with digital elements of that manufacturer is established;
>
> (c) the Member State in which the distributor making available on the market the highest number of products with digital elements of that manufacturer is established;
>
> (d) the Member State in which the highest number of users of products with digital elements of that manufacturer are located.
>
> In relation to the third subparagraph, point (d), a manufacturer may submit notifications related to any subsequent actively exploited vulnerability or severe incident having an impact on the security of the product with digital elements to the same CSIRT designated as coordinator to which it first reported.
>
> 8. After becoming aware of an actively exploited vulnerability or a severe incident having an impact on the security of the product with digital elements, the manufacturer shall inform the impacted users of the product with digital elements, and where appropriate all users, of that vulnerability or incident and, where necessary, of any risk mitigation and corrective measures that the users can deploy to mitigate the impact of that vulnerability or incident, where appropriate in a structured, machine-readable format that is easily automatically processable. Where the manufacturer fails to inform the users of the product with digital elements in a timely manner, the notified CSIRTs designated as coordinators may provide such information to the users when considered to be proportionate and necessary for preventing or mitigating the impact of that vulnerability or incident.
>
> 9. By 11 December 2025, the Commission shall adopt delegated acts in accordance with Article 61 of this Regulation to supplement this Regulation by specifying the terms and conditions for applying the cybersecurity-related grounds in relation to delaying the dissemination of notifications as referred to in Article 16(2) of this Regulation. The Commission shall cooperate with the CSIRTs network established pursuant to Article 15 of Directive (EU) 2022/2555 and ENISA in preparing the draft delegated acts.
>
> 10. The Commission may, by means of implementing acts, specify further the format and procedures of the notifications referred to in this Article as well as in Articles 15 and 16. Those implementing acts shall be adopted in accordance with the examination procedure referred to in Article 62(2). The Commission shall cooperate with the CSIRTs network and ENISA in preparing those draft implementing acts.

Notes on Art 14:

- **Ceasing operations.** Art 14 has no ceasing-operations provision. See Art 13(23) in section 3.
- **Open-source software stewards.** Art 24(3) extends parts of Art 14 to them:
  > 3. The obligations laid down in Article 14(1) shall apply to open-source software stewards to the extent that they are involved in the development of the products with digital elements. The obligations laid down in Article 14(3) and (8) shall apply to open-source software stewards to the extent that severe incidents having an impact on the security of products with digital elements affect network and information systems provided by the open-source software stewards for the development of such products.

  Source: CRA, Art 24(3). It applies from 11 Dec 2027 (EC reporting page: "In accordance with Article 71(2) of the CRA, open-source software stewards are subject to reporting obligations (Article 24(3)) from 11 December 2027.").
- **Fines.** Art 64 sets the fines and an exemption:
  > 2. Non-compliance with the essential cybersecurity requirements set out in Annex I and the obligations set out in Articles 13 and 14 shall be subject to administrative fines of up to EUR 15 000 000 or, if the offender is an undertaking, up to 2,5 % of the its total worldwide annual turnover for the preceding financial year, whichever is higher.

  Source: CRA, Art 64(2). The typo "the its" is in the official text.

  > (a)
  > manufacturers that qualify as microenterprises or small enterprises with regard to any failure to meet the deadline referred to in Article 14(2), point (a), or Article 14(4), point (a);

  Source: CRA, Art 64(10)(a). This exempts micro and small enterprises from fines for missing the **24 h early warning deadline only**. The 72 h notification, the final report and Art 14(8) are not covered by this exemption.

---

## 5. Art 15 (voluntary reporting), Art 16 (single reporting platform), Art 17 (other provisions)

### Art 15

> 1. Manufacturers as well as other natural or legal persons may notify any vulnerability contained in a product with digital elements as well as cyber threats that could affect the risk profile of a product with digital elements on a voluntary basis to a CSIRT designated as coordinator or ENISA.
>
> 2. Manufacturers as well as other natural or legal persons may notify any incident having an impact on the security of the product with digital elements as well as near misses that could have resulted in such an incident on a voluntary basis to a CSIRT designated as coordinator or ENISA.

Source: CRA, Art 15(1)-(2).

> 4. Where a natural or legal person other than the manufacturer notifies an actively exploited vulnerability or a severe incident having an impact on the security of a product with digital elements in accordance with paragraph 1 or 2, the CSIRT designated as coordinator shall without undue delay inform the manufacturer.
>
> 5. The CSIRTs designated as coordinators as well as ENISA shall ensure the confidentiality and appropriate protection of the information provided by a notifying natural or legal person. Without prejudice to the prevention, investigation, detection and prosecution of criminal offences, voluntary reporting shall not result in the imposition of any additional obligations upon a notifying natural or legal person to which it would not have been subject had it not submitted the notification.

Source: CRA, Art 15(4)-(5). Note from the ENISA SRP FAQ (Q4): "Voluntary reporting under Art. 15 will be introduced in a future phase of the platform."

### Art 16

> 1. For the purposes of the notifications referred to in Article 14(1) and (3) and Article 15(1) and (2) and in order to simplify the reporting obligations of manufacturers, a single reporting platform shall be established by ENISA. The day-to-day operations of that single reporting platform shall be managed and maintained by ENISA. The architecture of the single reporting platform shall allow Member States and ENISA to put in place their own electronic notification end-points.
>
> 2. After receiving a notification, the CSIRT designated as coordinator initially receiving the notification shall, without delay, disseminate the notification via the single reporting platform to the CSIRTs designated as coordinators on the territory of which the manufacturer has indicated that the product with digital elements has been made available.
>
> In exceptional circumstances and, in particular, upon request by the manufacturer and in light of the level of sensitivity of the notified information as indicated by the manufacturer under Article 14(2), point (a), of this Regulation, the dissemination of the notification may be delayed based on justified cybersecurity-related grounds for a period of time that is strictly necessary, including where a vulnerability is subject to a coordinated vulnerability disclosure procedure as referred to in Article 12(1) of Directive (EU) 2022/2555. Where a CSIRT decides to withhold a notification, it shall immediately inform ENISA about the decision and provide both a justification for withholding the notification as well as an indication of when it will disseminate the notification in accordance with the dissemination procedure laid down in this paragraph. ENISA may support the CSIRT on the application of cybersecurity-related grounds in relation to delaying the dissemination of the notification.
>
> In particularly exceptional circumstances, where the manufacturer indicates in the notification referred to in Article 14(2), point (b):
>
> (a) that the notified vulnerability has been actively exploited by a malicious actor and, according to the information available, it has been exploited in no other Member State than the one of the CSIRT designated as coordinator to which the manufacturer has notified the vulnerability;
>
> (b) that any immediate further dissemination of the notified vulnerability would likely result in the supply of information the disclosure of which would be contrary to the essential interests of that Member State; or
>
> (c) that the notified vulnerability poses an imminent high cybersecurity risk stemming from the further dissemination;
>
> only the information that a notification was made by the manufacturer, the general information about the product, the information on the general nature of the exploit and the information that security related grounds were raised are to be made available simultaneously to ENISA until the full notification is disseminated to the CSIRTs concerned and ENISA. Where, based on that information, ENISA considers that there is a systemic risk affecting security in the internal market, it shall recommend to the recipient CSIRT that it disseminate the full notification to the other CSIRTs designated as coordinators and to ENISA itself.
>
> 3. After receiving a notification of an actively exploited vulnerability in a product with digital elements or of a severe incident having an impact on the security of a product with digital elements, the CSIRTs designated as coordinators shall provide the market surveillance authorities of their respective Member States with the notified information necessary for the market surveillance authorities to fulfil their obligations under this Regulation.

Source: CRA, Art 16(1)-(3).

**Drafting quirk:** Art 16(2), second subparagraph, refers to sensitivity "as indicated by the manufacturer under Article 14(2), point (a)". However, the sensitivity indication actually appears in Art 14(2), **point (b)** (the 72 h notification), and in Art 14(4)(b) for incidents. Art 14(2)(a) does not mention sensitivity. Quote both provisions as written and do not "correct" them in product copy.

> 6. Where a CSIRT designated as coordinator has been made aware of an actively exploited vulnerability as part of a coordinated vulnerability disclosure procedure as referred to in Article 12(1) of Directive (EU) 2022/2555, the CSIRT designated as coordinator initially receiving the notification may delay the dissemination of the relevant notification via the single reporting platform based on justified cybersecurity-related grounds for a period that is no longer than is strictly necessary and until consent for disclosure by the involved coordinated vulnerability disclosure parties is given. That requirement shall not prevent manufacturers from notifying such a vulnerability on a voluntary basis in accordance with the procedure laid down in this Article.

Source: CRA, Art 16(6). Art 16(4)-(5) cover ENISA's security of the platform; they are not quoted here.

### Art 17

> 2. Where public awareness is necessary to prevent or mitigate a severe incident having an impact on the security of the product with digital elements or to handle an ongoing incident, or where disclosure of the incident is otherwise in the public interest, the CSIRT designated as coordinator of the relevant Member State may, after consulting the manufacturer concerned and, where appropriate, in cooperation with ENISA, inform the public about the incident or require the manufacturer to do so.

Source: CRA, Art 17(2).

> 4. The mere act of notification in accordance with Article 14(1) and (3) or Article 15(1) and (2) shall not subject the notifying natural or legal person to increased liability.
>
> 5. After a security update or another form of corrective or mitigating measure is available, ENISA shall, in agreement with the manufacturer of the product with digital elements concerned, add the publicly known vulnerability notified pursuant to Article 14(1) or Article 15(1) of this Regulation to the European vulnerability database established pursuant to Article 12(2) of Directive (EU) 2022/2555.
>
> 6. The CSIRTs designated as coordinators shall provide helpdesk support in relation to the reporting obligations pursuant to Article 14 to manufacturers and in particular manufacturers that qualify as microenterprises or as small or medium-sized enterprises.

Source: CRA, Art 17(4)-(6). Art 17(1) covers EU-CyCLONe and Art 17(3) covers ENISA's 24-monthly trend report.

---

## 6. Dates of application (Art 69 transitional provisions, Art 71)

> 2. Products with digital elements that have been placed on the market before 11 December 2027 shall be subject to the requirements set out in this Regulation only if, from that date, those products are subject to a substantial modification.
>
> 3. By way of derogation from paragraph 2 of this Article, the obligations laid down in Article 14 shall apply to all products with digital elements that fall within the scope of this Regulation that have been placed on the market before 11 December 2027.

Source: CRA, Art 69(2)-(3). **Confirmed:** Art 14 reporting covers legacy products already on the market.

> 1. This Regulation shall enter into force on the twentieth day following that of its publication in the Official Journal of the European Union.
>
> 2. This Regulation shall apply from 11 December 2027.
>
> However, Article 14 shall apply from 11 September 2026 and Chapter IV (Articles 35 to 51) shall apply from 11 June 2026.

Source: CRA, Art 71(1)-(2). **Confirmed:** Art 14 applies from **11 September 2026** and the main obligations from **11 December 2027**. Chapter IV covers notification of conformity assessment bodies and applies from 11 June 2026.

> This Regulation should apply from 11 December 2027, with exception of the reporting obligations concerning actively exploited vulnerabilities and severe incidents having an impact on the security of products with digital elements, which should apply from 11 September 2026 and of the provisions on notification of conformity assessment bodies, which should apply from 11 June 2026.

Source: CRA, Recital 126.

> Furthermore, unlike the vulnerability handling obligations, which continue only for the length of a product’s support period, the reporting obligations continue to apply after a product with digital elements is no longer supported. Where a product with digital elements was placed on the market before 11 December 2027, or where its support period has ended, the manufacturer is not required to comply with the vulnerability handling obligations set out in Part II of Annex I.

Source: Guidance C/2026/6013, para 210. This is non-binding, but important: **reporting outlives the support period.**

---

## 7. Annex I Part II (in full) and Annex II items

### Annex I, Part II: Vulnerability handling requirements (verbatim, complete)

> Part II Vulnerability handling requirements
>
> Manufacturers of products with digital elements shall:
>
> (1) identify and document vulnerabilities and components contained in products with digital elements, including by drawing up a software bill of materials in a commonly used and machine-readable format covering at the very least the top-level dependencies of the products;
>
> (2) in relation to the risks posed to products with digital elements, address and remediate vulnerabilities without delay, including by providing security updates; where technically feasible, new security updates shall be provided separately from functionality updates;
>
> (3) apply effective and regular tests and reviews of the security of the product with digital elements;
>
> (4) once a security update has been made available, share and publicly disclose information about fixed vulnerabilities, including a description of the vulnerabilities, information allowing users to identify the product with digital elements affected, the impacts of the vulnerabilities, their severity and clear and accessible information helping users to remediate the vulnerabilities; in duly justified cases, where manufacturers consider the security risks of publication to outweigh the security benefits, they may delay making public information regarding a fixed vulnerability until after users have been given the possibility to apply the relevant patch;
>
> (5) put in place and enforce a policy on coordinated vulnerability disclosure;
>
> (6) take measures to facilitate the sharing of information about potential vulnerabilities in their product with digital elements as well as in third-party components contained in that product, including by providing a contact address for the reporting of the vulnerabilities discovered in the product with digital elements;
>
> (7) provide for mechanisms to securely distribute updates for products with digital elements to ensure that vulnerabilities are fixed or mitigated in a timely manner and, where applicable for security updates, in an automatic manner;
>
> (8) ensure that, where security updates are available to address identified security issues, they are disseminated without delay and, unless otherwise agreed between a manufacturer and a business user in relation to a tailor-made product with digital elements, free of charge, accompanied by advisory messages providing users with the relevant information, including on potential action to be taken.

Source: CRA, Annex I, Part II.

Related Part I item: "(a) be made available on the market without known exploitable vulnerabilities;" (CRA, Annex I, Part I, point (2)(a)).

### Annex II: Information and instructions to the user (relevant items)

> At minimum, the product with digital elements shall be accompanied by:

> 2.
> the single point of contact where information about vulnerabilities of the product with digital elements can be reported and received, and where the manufacturer’s policy on coordinated vulnerability disclosure can be found;

> 7.
> the type of technical security support offered by the manufacturer and the end-date of the support period during which users can expect vulnerabilities to be handled and to receive security updates;

> 9.
> If the manufacturer decides to make available the software bill of materials to the user, information on where the software bill of materials can be accessed.

Source: CRA, Annex II, introductory sentence and points 2, 7 and 9. Point 1 covers manufacturer contact details and point 3 covers product identification.

---

## 8. Relevant recitals

**"Becoming aware":** no CRA recital defines or explains "becoming aware". The words "aware" or "awareness" appear in the recitals only in unrelated senses (situational awareness, public awareness). The operative explanation is in the Commission Guidance, paras 211-214 (section 10). **The recitals also contain no dedicated "early warning" explanation.** Recital 126 covers the dates only.

> Actively exploited vulnerabilities concern instances where a manufacturer establishes that a security breach affecting its users or any other natural or legal persons has resulted from a malicious actor making use of a flaw in one of the products with digital elements made available on the market by the manufacturer. Examples of such vulnerabilities could be weaknesses in a product’s identification and authentication functions. Vulnerabilities that are discovered with no malicious intent for purposes of good faith testing, investigation, correction or disclosure to promote the security or safety of the system owner and its users should not be subject to mandatory notification. Severe incidents having an impact on the security of the product with digital elements, on the other hand, refer to situations where a cybersecurity incident affects the development, production or maintenance processes of the manufacturer in such a way that it could result in an increased cybersecurity risk for users or other persons. Such a severe incident could include a situation where an attacker has successfully introduced malicious code into the release channel via which the manufacturer releases security updates to users.

Source: CRA, Recital 68. This is the key recital on "actively exploited" and on severe incidents.

> Manufacturers should notify actively exploited vulnerabilities to ensure that the CSIRTs designated as coordinators, and ENISA, have an adequate overview of such vulnerabilities and are provided with the information necessary to fulfil their tasks as set out in Directive (EU) 2022/2555 and raise the overall level of cybersecurity of essential and important entities as referred to in Article 3 of that Directive, as well as to ensure the effective functioning of market surveillance authorities. As most products with digital elements are marketed across the entire internal market, any exploited vulnerability in a product with digital elements should be considered to be a threat to the functioning of the internal market. ENISA should, in agreement with the manufacturer, disclose fixed vulnerabilities to the European vulnerability database established pursuant to Article 12(2) of Directive (EU) 2022/2555.

Source: CRA, Recital 66 (first three sentences).

> In order to ensure that users can react quickly to severe incidents having an impact on the security of their products with digital elements, manufacturers should also inform their users about any such incident and, where applicable, about any corrective measures that the users can deploy to mitigate the impact of the incident, for example by publishing relevant information on their websites or, where the manufacturer is able to contact the users and where justified by the cybersecurity risks, by reaching out to the users directly.

Source: CRA, Recital 67 (second sentence).

> To ensure that notifications can be disseminated quickly to all relevant CSIRTs designated as coordinators and to enable manufacturers to submit a single notification at each stage of the notification process, a single reporting platform with national electronic notification end-points should be established by ENISA.

Source: CRA, Recital 69 (first sentence).

> Examples of cybersecurity-related grounds include an ongoing coordinated vulnerability disclosure procedure or situations in which a manufacturer is expected to provide a mitigating measure shortly and the cybersecurity risks of an immediate dissemination via the single reporting platform outweigh its benefits.

Source: CRA, Recital 70 (excerpt).

> When manufacturers notify an actively exploited vulnerability or a severe incident having an impact on the security of the product with digital elements, they should indicate how sensitive they consider the notified information to be.

Source: CRA, Recital 71 (first sentence).

> Where, in the exercise of due diligence, the manufacturer of the product with digital elements identifies a vulnerability in a component, including in a free and open-source component, it should inform the person or entity manufacturing or maintaining the component, address and remediate the vulnerability, and, where applicable, provide the person or entity with the applied security fix.

Source: CRA, Recital 34 (last sentence). Recital 34 also lists the due-diligence actions, including "verifying that a component is free from vulnerabilities registered in the European vulnerability database established pursuant to Article 12(2) of Directive (EU) 2022/2555 or other publicly accessible vulnerability databases".

> Given that administrative fines do not apply to microenterprises or small enterprises for a failure to meet the 24-hour deadline for the early warning notification of actively exploited vulnerabilities or severe incidents having an impact on the security of the product with digital elements, nor to open-source software stewards for any infringement of this Regulation, and subject to the principle that penalties should be effective, proportionate and dissuasive, Member States should not impose other kinds of penalties with pecuniary character on those entities.

Source: CRA, Recital 120 (last sentence).

---

## 9. Operational: ENISA Single Reporting Platform (SRP)

**Launch date: 11 September 2026.**

> The platform has become operational on **11 September 2026,** coinciding with the date on which the CRA **reporting obligations** under Art.14 are applicable.

Source: ENISA SRP FAQ, Q4 (updated 17 Nov 2026). Also on the ENISA news item "The CRA Single Reporting Platform is launched" (https://www.enisa.europa.eu/news/the-cra-single-reporting-platform-is-launched), which says: "The EU Agency for Cybersecurity (ENISA) has deployed the initial operating capability of the Single Reporting Platform (SRP)." The Commission news item of 11 Sep 2026 (https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en) says the same.

**Portal URL:** https://portal.cra-srp.enisa.europa.eu/ (ENISA SRP page and FAQ Q9). The ENISA SRP page adds: "On 15 December 2026, the CRA SRP was upgraded to version 1.6."

**Access:**

> Assigned Representatives (ARs) of manufacturers and, once applicable, open-source software stewards must have an **EU Login account with multi-factor authentication (MFA) enabled** and use it to register on the SRP.

> There can be only one Primary AR per manufacturer and up to 20 Secondary ARs.

> **Verification takes place in parallel with the reporting process and does not prevent an AR from submitting notifications while validation is pending.** ARs whose manufacturer association has not yet been verified may submit up to 20 notifications for that manufacturer before verification becomes mandatory.

Source: ENISA SRP FAQ, Q9.

**API or machine-to-machine submission: none. Web interface only.**

> Organisations may automate their internal reporting workflows and integrate CRA reporting requirements into their own systems and databases. However, no Application Programming Interface (API) will be provided at the initial release of the SRP, so notifications must be submitted through the platform interface. API functionality may be considered in a future phase of the SRP.

Source: ENISA SRP FAQ, Q15.

**One notification per event:**

> Only one notification is required for any given actively exploited vulnerability (AEV) or severe incident (SI), even when a manufacturer has multiple branches or subsidiaries in the EU and/or its parent company is headquartered outside the EU.

Source: ENISA SRP FAQ, Q8. This is about corporate structure. **Whether one notification can cover several *products* is not stated in any source read: UNVERIFIED.** The form has one "Product Name" field (max 255 characters) and one "Product Version" field that accepts a range. The glossary example is "4.0 to 4.2.1".

**Language:** "Since its launch, the platform is available in English only." (ENISA SRP FAQ, Q24)

**If the SRP is down:**

> If the SRP is temporarily unavailable, manufacturers should wait until it becomes available again and then submit the required notification. If, in the meantime, manufacturers consider that immediate communication is necessary before the SRP is restored, they may contact their designated CSIRT directly. Please note, however, that even where the CSIRT has been contacted directly, the notification must still be submitted through the SRP once it is available again in accordance with the CRA.

Source: ENISA SRP FAQ, Q25.

**SRP deadline counters (a surprise):**

> **72-hour counter**: In the current release, the 72-hour counter displays a due date/time 48hrs after submission of the 24-hour Early Warning. As a result, in some cases, a notification may be displayed as overdue before 72 hours have elapsed since the manufacturer or open-source software steward became aware of the event. This logic will be updated in a future release to calculate the deadline using the "Date/Time when you became aware of the incident/actively exploited vulnerability" field for both AEVs and SIs.

> For AEVs, no counter is currently implemented, as the Final Report deadline depends on the date and time when a corrective or mitigating measure becomes available. For SIs, the counter displays a due date one month after submission of the 72-hour Severe Incident Notification.

Source: ENISA SRP FAQ, Q26.

**Workflow states:** Early Warning, then "72h Submitted" (or "72h Submitted under PEC"), then "FR Submitted". A notification "becomes non‑editable after the submission of a Final Report". "Concerned CSIRTs will receive the Early Warning only after manual dissemination by the CSIRT Designated as Coordinator." (ENISA guidance "CRA SRP - AR Notification Submission and Update", last updated 12 September 2026, https://www.enisa.europa.eu/topics/product-security/single-reporting-platform-srp/cra-srp-guidance-ar-notification-submission-and-update)

**Wrong CSIRT:** "If the wrong CDaC is selected, the notification may be invalidated and will need to be resubmitted to the correct CDaC." (ENISA SRP FAQ, Q18)

**Cancelling a submission:** "A report can be closed only by the CSIRT Designated as Coordinator (CDaC)" (ENISA SRP FAQ, Q34).

### SRP form fields (SRP Glossary v1.7, 27 Nov 2026)

Key: EW = Early Warning (24 h), 72h = 72-hour notification, FR = Final Report. "Req" = Required, "Mand" = Mandatory, "Opt" = Optional, "—" = N/A. Field names are as written in the glossary.

**Common fields**

| # | Field | Applies to | EW | 72h | FR |
|---|---|---|---|---|---|
| 1 | Notification type (Actively Exploited Vulnerability/Severe Incident) | Both | Req | — | — |
| 2 | Title (max 255) | Both | Req | — | — |
| 3 | Summary (max 4000) | Both | Req | — | — |
| 4 | Manufacturer name (auto-populated) | Both | Req | — | — |
| 5 | Member States where product available (CSIRT Designated as Coordinator and Concerned CSIRTs) | Both | Req | — | — |
| 6 | Product Name (max 255) | Both | Req | — | — |
| 7 | Product Version (max 255; version or range) | Both | Req | — | — |
| 7a | Additional Information (about the manufacturer) | Both | Opt | — | — |
| 8 | Product Type (Default/Important/Critical) | Both | Opt | — | — |
| 9 | Product class | Both | Opt | — | — |
| 10 | Product category | Both | Opt | — | — |
| 11 | End of the support indicator (Yes/No) | Both | Opt | — | — |
| 12 | Component name | Both | Opt | — | — |
| 13 | Mitigating measure expected shortly (Yes/No/Already exists) | Both | Opt | — | — |
| 14 | User Action able to reduce impact | Both | Opt | — | — |
| 15 | Considered sensitivity of information (max 255) | Both | Opt | Opt | — |
| 16 | Corrective or mitigating measures taken | Both | Opt | Opt | Req |
| 17 | Corrective or mitigating measures that users can take | Both | Opt | Opt | Req |
| 18 | Attack vector | Both | — | Opt | — |

**Actively exploited vulnerability (AEV) fields**

| # | Field | EW | 72h | FR |
|---|---|---|---|---|
| v19 | CVE ID | Opt | — | — |
| v20 | EUVD ID | Opt | — | — |
| v21 | General information | Opt | **Req** | — |
| v22 | Date when corrective or mitigating measure has been available | Opt | Opt | **Req** |
| v23 | Details about the security update/corrective measure available | Opt | Opt | **Req** |
| v24 | Description of the severity of the vulnerability | Opt | Opt | **Req** |
| v25 | Description of the impact of the vulnerability | Opt | Opt | **Req** |
| v26 | Date and time when you become aware of the Actively Exploited Vulnerability (timezone derived from settings) | **Mand** | — | — |
| v26a | Date and time when the Actively Exploited Vulnerability occurred | Opt | copied | — |
| v27 | Malicious actor that has exploited/is exploiting the vulnerability (max 100) | Opt | Opt | Req if available |
| v28 | Particularly Exceptional Circumstances (PEC) | — | Opt | — |
| v29 | PEC Delay Reason | — | Opt upon PEC | — |
| v30 | Please provide further information (max 800) | — | Opt under PEC | — |

**Severe incident (SI) fields**

| # | Field | EW | 72h | FR |
|---|---|---|---|---|
| i31 | Incident is suspected of unlawful or malicious acts (Yes/No/Unknown) | **Req** | copied/updated | — |
| i32 | General information, about the nature of the incident | Opt | **Req** | — |
| i33 | Applied and ongoing mitigation measures | Opt | Opt | **Req** |
| i34 | Detailed description of the Severity of the incident | Opt | Opt | **Req** |
| i35 | Detailed description of the Impact of the incident | Opt | Opt | **Req** |
| i36 | Type of Threat or root cause that is likely to have triggered incident | Opt | Opt | **Req** |
| i37 | Date and time when you become aware of the incident | **Mand** | — | — |
| i38 | Date and time when the incident occurred | Opt | Opt | — |
| i39 | Initial assessment of the incident | Opt | **Req** | — |

**Notes fields:** 40 AR Note and 41 CSIRT Note, optional at all stages.

**TLP:** the SRP form has **no TLP field**. Sensitivity is free text (field 15). TLP and PAP are named only in DelReg 2026/881, Art 3, as protocols the CSIRT may use (section 10).

---

## 10. Commission acts, guidance and FAQ on reporting

### Implementing act on notification format (Art 14(10))

**None found.** Art 14(10) is a "may" power. The Commission's CRA implementation timeline (https://digital-strategy.ec.europa.eu/en/factpages/cyber-resilience-act-implementation, last update 14 December 2026) lists the following and **no** implementing act on notification format:

- Implementing Regulation (EU) 2025/2392 (technical descriptions of important and critical products, 28 Nov 2025)
- the delegated act on withholding notifications (11 Dec 2025)

The ENISA SRP FAQ Q19 says the Commission "Adopts delegated and implementing acts (e.g., for delay criteria and report formats)". This is a description of the role, not evidence that a format act exists.

### Delegated act on delaying dissemination (Art 14(9)): Delegated Regulation (EU) 2026/881

> The CSIRT initially receiving the notification may decide to delay for a period of time limited to that strictly necessary the dissemination of notifications or parts thereof to relevant CSIRTs in cases where, in light of the sensitivity of the notified information, the cybersecurity risks posed by the dissemination outweigh its security benefits and those risks cannot be mitigated by placing restrictions on the handling or further sharing of the notification through appropriate protocols, such as the Traffic Light Protocol (TLP) or the Permissible Actions Protocol (PAP), and where at least one of the following conditions is met:
>
> (a) the manufacturer has informed the CSIRT initially receiving the notification that an effective risk mitigation measure, such as a security update or user guidance, is expected to be made available within 72 hours; if an effective risk mitigation measure is not made available within this timeframe, the CSIRT initially receiving the notification shall disseminate the notification to the relevant CSIRTs;

Source: DelReg 2026/881, Art 3 (opening and point (a)). Points (b)-(d) cover:

- (b) the information being enough to create an exploitation technique;
- (c) the CSIRT being able to share enough for mitigation;
- (d) a CVD where the CSIRT is the trusted intermediary.

Art 4 covers delay towards a specific compromised CSIRT. Art 5 covers delay if the SRP itself is compromised. The decision to delay belongs to the **CSIRT**, not the manufacturer. The manufacturer can only request a delay and indicate sensitivity.

### "Becoming aware": Commission Guidance C/2026/6013, section 9.1

> In some cases, a manufacturer will detect a suspicious event, or a third party, such as an individual, a customer, an entity, an authority, a media organisation or other source will bring a potential incident or vulnerability to its attention. In such cases, the manufacturer should assess the suspicious event immediately to determine whether it constitutes an actively exploited vulnerability or a severe incident having an impact on the security of the product with digital elements. The manufacturer is therefore to be regarded as having become aware when, after such an initial assessment, it has a reasonable degree of certainty that: (i) a vulnerability contained in its product with digital elements is being actively exploited; or (ii) a severe incident has occurred and has led to the security of its product with digital elements being compromised.

Source: Guidance, para 213.

> However, the emphasis should be on prompt action to carry out the initial assessment to determine whether such conditions are indeed met, particularly where the vulnerability may pose a significant risk, and if so, to take remedial action and notify in accordance with the CRA.

Source: Guidance, para 214 (last sentence). Para 212 says this is aligned with "recital 31 of Commission Implementing Regulation (EU) 2024/2690 and Section II(A) of the Guidelines 9/2022 on personal data breach notification under the GDPR."

> It should also be clarified that, because the obligation to report actively exploited vulnerabilities applies when the manufacturer becomes aware of active exploitation, the manufacturer is not required to report vulnerabilities of whose active exploitation it had already become aware before 11 September 2026 (the date on which the reporting obligation starts to apply).

Source: Guidance, para 217 (first sentence).

> The CRA does not specify how a manufacturer is to become aware of an actively exploited vulnerability or a severe incident, but rather imposes the obligation to notify in accordance with Articles 14 once it does.

Source: Commission FAQ v1.4, section 5.1. The FAQ then gives examples of how awareness can arise: customer or partner reports, threat-intelligence reports, government agencies, ethical hackers, telemetry or honeypots, and dark-web monitoring. It adds: "this does not imply that the manufacturer is required to carry out such activities or monitor such channels to comply with the reporting obligations."

### Zero-days and good-faith research

> For example, a zero-day vulnerability discovered by ethical hackers, for which there is no evidence of previous malicious exploitation, and which is disclosed to the product's manufacturer as part of its bug-bounty programme (see Recital 76) is not an actively exploited vulnerability subject to mandatory reporting.

Source: Commission FAQ v1.4, section 5.2.

### Third-party and open-source components

> Where a product with digital elements contains an actively exploited vulnerability originating from a third-party component, the manufacturer of the product with digital elements is required to notify that actively exploited vulnerability. However, if a manufacturer is aware that a third-party component contains a vulnerability, but that vulnerability either (i) cannot be exploited in its product with digital elements (e.g. because the vulnerable code is not reachable) or (ii) has not been exploited in its product with digital elements, that vulnerability does not qualify as an actively exploited vulnerability contained in its product with digital elements, and therefore it is not subject to mandatory reporting for that manufacturer.

Source: Guidance, para 218. The Commission FAQ 5.4 adds: "The manufacturer of the integrated component is also required to notify it, if that component has been placed on the market."

**Important nuance:** the Guidance test is exploited **in its product** ("has not been exploited in its product with digital elements"). A component CVE that is exploited in the wild elsewhere is not automatically reportable for every integrator.

> Furthermore, in order to reduce the burden on upstream maintainers, particularly in open-source projects, manufacturers are not required to report upstream where they can confirm that the person or entity manufacturing or maintaining a component is aware of the existence of a vulnerability.

Source: Guidance, para 223. This concerns Art 13(6) upstream reporting. Para 225 adds that upstream reporting is not required "where the component no longer has a maintainer".

### Informing users (Art 14(8)) is risk-based

> In particular, the provision of information about an actively exploited vulnerability or a severe incident does not imply that such information must be made public or disclosed indiscriminately.

Source: Guidance, para 220.

### When a vulnerability is "known" (Annex I Part I (2)(a))

> A vulnerability should be regarded as known when it is listed in relevant publicly accessible vulnerability databases, such as the European vulnerability database established by Article 12(2) of Directive (EU) 2022/2555 or other prominent vulnerability databases.

Source: Guidance, para 233. Note that this concerns "known exploitable", **not** "actively exploited".

### Weekends and holidays

**Not addressed** in the CRA, the Guidance, the Commission FAQ, the ENISA SRP FAQ or the SRP Glossary (searched for weekend, holiday, calendar, working day and business day).

The CRA states "in any event within 24 hours" and "within 72 hours" with no working-day carve-out. The general EU rule on time limits, Regulation (EEC, Euratom) No 1182/71 (https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:31971R1182), says:

> 3. The periods concerned shall include public holidays, Sundays and Saturdays, save where these are expressly excepted or where the periods are expressed in working days.
>
> 4. Where the last day of a period expressed otherwise than in hours is a public holiday, Sunday or Saturday, the period shall end with the expiry of the last hour of the following working day.

Source: Regulation 1182/71, Art 3(3)-(4). By its Art 1, that Regulation applies to "acts of the Council or Commission". **Whether it governs the CRA's Art 14 deadlines is UNVERIFIED** (no CRA source says so). The product should treat 24 h and 72 h as **calendar (clock) hours including weekends and holidays**. It should not display any "next working day" extension for the 14-day or one-month final report either.

### Per-product reporting

The Art 14(1) obligation attaches to "the product with digital elements". The SRP form takes one product name and one version field per notification. **Whether one SRP notification may cover several distinct products is UNVERIFIED.** No official source addresses it.

### Digital Omnibus (pending)

The Commission's Digital Omnibus proposal (Nov 2025) would create a cross-law "Single-Entry Point" built on the CRA SRP. Per EPRS briefing PE 785.675 (March 2026, https://www.europarl.europa.eu/RegData/etudes/BRIE/2026/785675/EPRS_BRI(2026)785675_EN.pdf):

> SEP is to be developed and maintained by ENISA , building upon the single reporting platform established under the Cyber Resilience Act.

> The introduction of SEP does not change the substance of the underlying reporting obligations or the identity of the required addressees .

The spacing before the commas is as extracted from the PDF. **Adoption status as of Dec 2026: UNVERIFIED.**

---

## 11. CISA KEV, EU KEV and the European Vulnerability Database (EUVD)

### CISA KEV as evidence of active exploitation

**Not found in any legal or guidance source.** The CRA, DelReg 2026/881, the Guidance C/2026/6013, the Commission FAQ v1.4 and the ENISA SRP FAQ and Glossary were all searched for "KEV" and "CISA", with no hits.

CISA KEV appears **only** in ENISA's EUVD documentation, as a data source for exploitation markings:

> ...and enriches it with exploited vulnerability markings (such as [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)) and FIRST's Exploit Prediction scores ([EPSS](https://www.first.org/epss/)).

Source: EUVD FAQ Q6, https://euvd.enisa.europa.eu/faq (read 21 Dec 2026).

The legal trigger remains "reliable evidence that a malicious actor has exploited it in a system without permission of the system owner" (Art 3(42)), applied to the manufacturer's own product (Guidance para 218). A KEV listing is at most an input to the manufacturer's assessment, not a legal trigger.

### EU KEV catalogue

> The [EU KEV Catalogue](https://github.com/enisaeu/CNW/blob/main/eukev/eukev.json) assembles a validated listing of vulnerabilities known to have been exploited during attacks targeting entities within the EU. Information about confirmed exploitation activity is provided by EU CSIRTs Network members and ENISA, and will be further enriched by reports received from manufacturers and open-source software stewards through the CRA SRP. Known exploitation information provided via the EU KEV Catalogue is synchronised with the European Vulnerability Database (EUVD).

Source: ENISA Vulnerability Services page, https://www.enisa.europa.eu/topics/vulnerability-services (read 21 Dec 2026). The GitHub repo `enisaeu/CNW` declares **no licence** (GitHub API `"license": null`, checked 21 Dec 2026).

### EUVD lists exploited vulnerabilities: yes

> the "Exploited Vulnerability" dashboard highlights vulnerabilities reported being actively exploitated

Source: EUVD FAQ Q3. The typo "exploitated" is original.

### EUVD public API: yes, no authentication

The EUVD API documentation (https://euvd.enisa.europa.eu/apidoc, read 21 Dec 2026) lists the following endpoints on base `https://euvdservices.enisa.europa.eu`. Every one is "**Authentication:** No authentication required".

| Endpoint | What it returns | Limit |
|---|---|---|
| `/api/lastvulnerabilities` | latest vulnerabilities | max 8 records |
| `/api/exploitedvulnerabilities` | latest exploited vulnerabilities | max 8 records |
| `/api/criticalvulnerabilities` | latest critical vulnerabilities | max 8 records |
| `/api/search` | filtered search | max 100 per request |
| `/api/enisaid?id=` | one record; accepts an EUVD ID or a CVE | — |
| `/api/advisory?id=` | one advisory | — |
| `/api/dump/cve-euvd-mapping` | CSV mapping, daily 07:00 UTC | full dataset |
| `/api/kev/dump` | JSON dump | full dataset |

`/api/search` filters include `exploited=true`, `fromKEVDate`/`toKEVDate`, `vendor`, `product` and `text`. The KEV dump is described as:

> Consolidated Known Exploited Vulnerabilities from CISA KEV and ENISA EU KEV sources. Updated daily at 07:00 UTC.

Its fields are `cveId`, `euvdId`, `dateAdded` and `sources` (e.g. `cisa_kev`, `eukev_kev`). A live check on 21 Dec 2026 of `GET /api/exploitedvulnerabilities` returned HTTP 200 with `application/json`.

### EUVD data licence and reuse

**No EUVD-specific data licence was found.** The EUVD footer links to the general ENISA Legal Notice (https://www.enisa.europa.eu/about-enisa/legal-notice/legal-notice), which says:

> Reproduction of ENISA material published on this website is authorized, provided the source is acknowledged, unless it is stated otherwise.

> For any use or reproduction of photos or other material that is not under the ENISA copyright, permission must be sought directly from the copyright holders.

> In the context of ENISA’s IPR policy, the general principle is free access under open licenses.

Source: ENISA Legal Notice, sections 1.2 and 1.4.

EUVD records aggregate third-party data (CVE Program, GitHub Advisory Database, vendor advisories, CISA KEV, EPSS; EUVD FAQ Q6). The reuse terms of those upstream sources therefore also apply. **Whether the legal notice formally covers the euvd.enisa.europa.eu API data is UNVERIFIED.** Safe practice: attribute "Source: ENISA European Vulnerability Database (EUVD)" and the upstream source, and do not imply ENISA endorsement.

---

## 12. Implications for the product

1. **Two separate legal triggers, each with its own clocks.** Both triggers start at "becoming aware" (Art 14(1)-(4)):
   - Actively exploited vulnerability (AEV): 24 h early warning, then 72 h vulnerability notification, then final report **≤14 days after a corrective or mitigating measure is available**. The clock restarts from the fix, not from awareness.
   - Severe incident (SI): 24 h early warning, then 72 h incident notification, then final report **within one month after submission of the 72 h notification**.
2. **What starts the clock.** "Becoming aware" means having "a reasonable degree of certainty" after a prompt initial assessment (Guidance para 213). The app should record **both** "first signal received" and "awareness determined" timestamps, with who decided and why. Only the second starts the legal clocks. The SRP form asks for the awareness date and time (fields v26 and i37, Mandatory at EW). Never let the app decide awareness automatically; a human confirms it.
3. **AEV test is product-specific.** Use the Art 3(42) wording: "reliable evidence that a malicious actor has exploited it in a system without permission of the system owner". Third-party component CVEs are reportable only if exploited *in our product* (Guidance para 218). A component CVE flagged "exploited" in EUVD or CISA KEV is a **signal to assess**, never an automatic "must report". Good-faith research and bug-bounty finds without malicious exploitation are not mandatory reports (Recital 68; FAQ 5.2).
4. **Report content checklists.** Map each one to the SRP fields in section 9.
   - **AEV EW:** Member States where made available, plus SRP-required title, summary, product, version and awareness time.
   - **AEV 72 h:** general info on product, nature of the exploit and vulnerability, corrective or mitigating measures taken and those users can take, and sensitivity.
   - **AEV FR:** description incl. severity and impact, malicious actor (where available), and security update or corrective measure details.
   - **SI EW:** suspected unlawful or malicious (Y/N/Unknown), plus Member States.
   - **SI 72 h:** nature, initial assessment, measures taken, user measures and sensitivity.
   - **SI FR:** detailed description incl. severity and impact, threat type or root cause, and applied and ongoing mitigations.
5. **Severity test for incidents** is Art 14(5)(a)/(b) only: sensitive or important data or functions, or introduction or execution of malicious code. Quote it verbatim in the triage UI.
6. **Submission is manual, web-only.** There is no SRP API (ENISA SRP FAQ Q15). The app can **prepare, copy-ready and track** each stage, but must not claim to "submit to ENISA" or "file automatically". A human submits on portal.cra-srp.enisa.europa.eu with EU Login and MFA.
7. **Do not mirror the SRP's own counters.** The SRP currently shows the 72 h due time as EW-submission + 48 h, and has no AEV final-report counter (ENISA SRP FAQ Q26). Compute deadlines from the legal trigger (awareness time, or fix-availability time for the AEV final report) and treat hours as calendar hours (section 10, weekends).
8. **Recipient routing.** Submit to the CSIRT designated as coordinator of the **main establishment** Member State (Art 14(7)), with the fallback cascade for non-EU manufacturers. The app should store this per manufacturer and the Member States where each product is made available (needed at EW).
9. **Separate user-information task (Art 14(8)).** "Inform the impacted users" after awareness. It has no fixed deadline ("in a timely manner" applies to CSIRT fallback), is risk-based and need not be public (Guidance para 220). Machine-readable format is encouraged ("where appropriate"), e.g. CSAF advisories. This is a different task from the Annex I Part II(4) public disclosure **after** a security update.
10. **Upstream reporting (Art 13(6)) is a separate task** from SRP reporting. It applies to any identified vulnerability in a component, exploited or not, unless the maintainer is confirmed aware or the component has no maintainer (Guidance paras 223, 225). Share fixes in machine-readable form where appropriate.
11. **Coverage and scope.** Reporting applies to **all in-scope products already on the market** (Art 69(3)) and continues **after the support period ends** (Guidance para 210). It does not apply retroactively to exploitation known before 11 Sep 2026 (Guidance para 217). It is **out of scope** for products under MDR/IVDR (2017/745, 2017/746), vehicle type-approval (2019/2144), aviation-certified products (2018/1139), marine equipment (2014/90/EU), national security or defence products, identical spare parts, and pure SaaS (NIS2 instead, Recital 12). Open-source stewards are in scope only from 11 Dec 2027 (Art 24(3), Art 71(2)).
12. **Penalties wording.** Fines reach up to EUR 15 000 000 or 2,5 % (Art 64(2)). Micro and small enterprises are exempt from fines **only for missing the 24 h early warning** (Art 64(10)(a)). Do not overstate this exemption.
13. **Words we must never use.** Do not say "CRA compliant", "ensures compliance", "guarantees compliance", "certified", "CE", "approved by ENISA" or "official ENISA tool". Do not say "automatically submits to ENISA" or "legal advice". Do not say "KEV-listed means you must report". Say instead: "helps you prepare and track CRA Article 14 notifications"; "deadlines are calculated from the awareness time you enter"; "you remain responsible for deciding and submitting". Never name ENISA or the Commission in a way that implies endorsement, and never use the ENISA logo (Legal Notice 1.3 limits it to press and media use).
14. **Quote, don't paraphrase.** In the README and video, use exactly "within 24 hours", "within 72 hours", "no later than 14 days after a corrective or mitigating measure is available" and "within one month after the submission of the incident notification". Avoid "14 days after the 72-hour report", which is wrong for AEVs.
15. **Sensitivity and TLP.** The law asks the manufacturer to indicate "how sensitive the manufacturer considers the notified information to be" at the 72 h stage. The SRP has a free-text sensitivity field, not a TLP selector. A TLP label in our app is an internal convenience only; do not present it as an SRP field.

---

## 13. Discrepancies, surprises and UNVERIFIED items

### Clocks and dates

**Confirmed as expected:**

- 24 h early warning
- 72 h notification
- final report 14 days after a corrective or mitigating measure is available (AEV)
- final report one month after the 72 h incident notification (SI)
- Art 14 live from 11 Sep 2026
- main obligations from 11 Dec 2027
- SRP live 11 Sep 2026

**Surprises:**

- The SRP's own 72 h counter is EW-submission + 48 h, and there is no AEV final-report counter (ENISA SRP FAQ Q26).
- There is no SRP API.
- Voluntary (Art 15) reporting is not yet in the SRP.
- The SRP is English-only.
- Reporting continues after the support period ends.
- The "ceases operations" duty is Art 13(23), addressed to market surveillance authorities and users, not to the CSIRT.
- The micro and small-enterprise fine exemption covers the 24 h deadline only.

### Text quirks

- Art 16(2) cites "Article 14(2), point (a)" for sensitivity, but sensitivity is in 14(2)(b).
- The Commission FAQ 5.4 cites the product definition as "Article 3(10)"; in the CRA it is Art 3(1).
- Art 64(2) contains "the its" in the official text.

### UNVERIFIED

- Whether one SRP notification may cover several products.
- Whether Regulation 1182/71 governs CRA Art 14 deadlines (weekends and holidays).
- The EUVD data-specific licence.
- The adoption status of the Digital Omnibus Single-Entry Point.
- The contents of the ENISA SRP AR User Manual and Terms and Conditions PDFs. Both downloads returned HTML instead of PDF and were not read.
