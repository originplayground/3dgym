// Sources that are not in PubMed: public guidance pages and one public-domain manual.
const NHS = ( title, path ) => ( { by: 'NHS (UK)', title, url: `https://www.nhs.uk/${ path }/` } );
/** An excerpt Human Kinetics itself publishes from one of its books. Only the excerpt was read, not the whole book. */
const HK = ( by, title, path ) => ( { by, title: `${ title } (Human Kinetics, publisher’s excerpt)`, url: `https://us.humankinetics.com/blogs/excerpt/${ path }` } );
export const PAGES = {
	atp: { by: 'US Army', year: 2022, title: 'ATP 7-22.02, Holistic Health and Fitness Drills and Exercises', url: 'https://armypubs.army.mil/epubs/DR_pubs/DR_a/ARN45013-ATP_7-22.02-001-WEB-4.pdf', pdf: true },
	ao: { by: 'AO Foundation', title: 'Hand: functional anatomy and biomechanical concepts', url: 'https://surgeryreference.aofoundation.org/orthopedic-trauma/adult-trauma/further-reading/hand-functional-anatomy-and-biomechanical-concepts' },
	ouhsc: { by: 'D. Thompson, University of Oklahoma Health Sciences', title: 'Kinesiology notes: the hand', url: 'https://ouhsc.edu/bserdac/dthompso/web/namics/hand.htm' },
	'nhs-chest': NHS( 'Chest pain', 'conditions/chest-pain' ), 'nhs-back': NHS( 'Back pain', 'conditions/back-pain' ), 'nhs-sprain': NHS( 'Sprains and strains', 'conditions/sprains-and-strains' ), 'nhs-heat': NHS( 'Heat exhaustion and heatstroke', 'conditions/heat-exhaustion-heatstroke' ), 'nhs-head': NHS( 'Head injury and concussion', 'conditions/head-injury-and-concussion' ), 'nhs-faint': NHS( 'Fainting', 'conditions/fainting' ), 'nhs-adults': NHS( 'Physical activity guidelines for adults', 'live-well/exercise/physical-activity-guidelines-for-adults-aged-19-to-64' ), 'nhs-preg': NHS( 'Exercise in pregnancy', 'pregnancy/keeping-well/exercise' ),
	hkswing: HK( 'M. Hartle', 'Kettlebell Strength Training Anatomy', 'here-s-how-to-do-a-kettlebell-swing' ),
	hkrfess: HK( 'R. Alexander', 'Complete Conditioning for Soccer', 'building-strength-for-soccer-with-the-rear-foot-elevated-split-squat' ),
	hktri: HK( 'M. Klion and J. Cane', 'Triathlon Anatomy, 2nd edition', 'try-this-exercise-single-leg-deadlift' ),
	hkland: HK( 'A. Wellman', 'Complete Conditioning for Football', 'half-kneeling-landmine-one-arm-press' ),
	hkkbpress: HK( 'National Strength and Conditioning Association', 'Exercise Technique Manual for Resistance Training, 4th edition: one-arm kettlebell press', 'one-arm-kettlebell-press' ),
	hknordic: HK( 'National Strength and Conditioning Association', 'Exercise Technique Manual for Resistance Training, 4th edition: Nordic hamstring curl', 'nordic-hamstring-curl' ),
	hksoccer: HK( 'D. T. Kirkendall and A. Sayers', 'Soccer Anatomy, 2nd edition', 'this-exercise-could-save-your-acl-the-nordic-hamstring-curl' ),
	hkfront: HK( 'D. Austin and B. Mann', 'Powerlifting, 2nd edition', 'learn-this-foundational-exercise-front-squat' ),
	hkfarmer: HK( 'C. Slater and H. Campo', 'Strongman Training for Strength and Performance', 'farmer-s-carry' ),
	hkchop: HK( 'P. McCall', 'Smarter Recovery', 'see-the-chop-and-rotation' ),
	hkreverse: HK( 'N. Tumminello', 'Strength Training for Fat Loss, 2nd edition', 'sample-body-weight-training-exercises' ),
	hkable: HK( 'S. Scott', 'ABLE Bodies Balance Training, 2nd edition', 'how-to-improve-balance-with-multidirectional-lunges' ),
	hkblueprint: HK( 'D. Kolowich', 'The Bodyweight Blueprint', 'bodyweight-strength-workout' ),
	hkpast50: HK( 'W. Westcott and T. R. Baechle', 'Strength Training Past 50, 3rd edition', 'wall-squats-strengthen-quads-glutes-and-hamstrings' ),
	hkpushup: HK( 'N. L. Naternicola', 'Fitness: Steps to Success', 'proper-push-up-form' ),
	hkglute: HK( 'B. Contreras', 'Bodyweight Strength Training Anatomy, 2nd edition', 'glute-training-ideas' ),
	hkpilates: HK( 'R. Isacowitz', 'Pilates, 3rd edition', 'front-support-pilates-exercise' ),
	hkrace: HK( 'D. Magida and M. Rodriguez', 'The Essentials of Obstacle Race Training', 'balance-and-core-exercises' ),
};
