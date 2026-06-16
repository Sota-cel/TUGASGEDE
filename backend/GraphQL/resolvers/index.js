const queryResolver   = require('./queryResolver');
const mutationResolver = require('./mutationResolver');

const rootResolver = {
    ...queryResolver,
    ...mutationResolver,
};

module.exports = rootResolver;
