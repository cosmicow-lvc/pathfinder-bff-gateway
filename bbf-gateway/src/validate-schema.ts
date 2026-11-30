import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildSchema, validateSchema } from 'graphql';

const schemaPath = join(process.cwd(), 'schema', 'schema.graphql');
const source = await readFile(schemaPath, 'utf8');
const schema = buildSchema(source);
const errors = validateSchema(schema);

if (errors.length > 0) {
  throw new Error(errors.map((error) => error.message).join('\n'));
}

const queryFields = schema.getQueryType()?.getFields() ?? {};
const mutationFields = schema.getMutationType()?.getFields() ?? {};

const requiredQueries = ['buses', 'bus', 'drivers', 'optimizeRoute', 'cities', 'city', 'rutas', 'ruta', 'travels', 'travel'];
const requiredMutations = ['register', 'login', 'refreshToken', 'createDriver', 'createBus', 'changeBusStatus', 'createCity', 'updateCity', 'deleteCity', 'createRuta', 'deleteRuta', 'createTravel', 'updateTravel'];

for (const name of requiredQueries) {
  if (!queryFields[name]) throw new Error(`Missing query: ${name}`);
}
for (const name of requiredMutations) {
  if (!mutationFields[name]) throw new Error(`Missing mutation: ${name}`);
}

const optimizeInput = schema.getType('OptimizeRouteInput');
if (!optimizeInput) throw new Error('Missing input type: OptimizeRouteInput');

const busStatus = schema.getType('BusStatus');
if (!busStatus || busStatus.constructor.name !== 'GraphQLEnumType') {
  throw new Error('Missing enum type: BusStatus');
}
