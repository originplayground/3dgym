// Sources that are not in PubMed: public guidance pages and one public-domain manual.
const NHS = ( title, path ) => ( { by: 'NHS (UK)', title, url: `https://www.nhs.uk/${ path }/` } );
export const PAGES = {
	atp: { by: 'US Army', year: 2022, title: 'ATP 7-22.02, Holistic Health and Fitness Drills and Exercises', url: 'https://armypubs.army.mil/epubs/DR_pubs/DR_a/ARN45013-ATP_7-22.02-001-WEB-4.pdf', pdf: true },
	ao: { by: 'AO Foundation', title: 'Hand: functional anatomy and biomechanical concepts', url: 'https://surgeryreference.aofoundation.org/orthopedic-trauma/adult-trauma/further-reading/hand-functional-anatomy-and-biomechanical-concepts' },
	ouhsc: { by: 'D. Thompson, University of Oklahoma Health Sciences', title: 'Kinesiology notes: the hand', url: 'https://ouhsc.edu/bserdac/dthompso/web/namics/hand.htm' },
	'nhs-chest': NHS( 'Chest pain', 'conditions/chest-pain' ), 'nhs-back': NHS( 'Back pain', 'conditions/back-pain' ), 'nhs-sprain': NHS( 'Sprains and strains', 'conditions/sprains-and-strains' ), 'nhs-heat': NHS( 'Heat exhaustion and heatstroke', 'conditions/heat-exhaustion-heatstroke' ), 'nhs-head': NHS( 'Head injury and concussion', 'conditions/head-injury-and-concussion' ), 'nhs-faint': NHS( 'Fainting', 'conditions/fainting' ), 'nhs-adults': NHS( 'Physical activity guidelines for adults', 'live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64' ), 'nhs-preg': NHS( 'Exercise in pregnancy', 'pregnancy/keeping-well/exercise' ),
};
