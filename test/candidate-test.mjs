import { expect } from 'chai';
import {
  resetDB,
  getEndpoint,
  postEndpoint,
  getEndpointById,
  updateEndpoint,
  deleteEndpoint,
  clearDB,
  postDeletionEndpoint,
  deleteDeletionEndpoint,
  getDeletionsEndpoint,
} from './utils/endpoints.mjs';

describe('Candidates Endpoint', function () {
  this.beforeEach(async function () {
    await resetDB();
  });

  it('should retrieve the seed data candidates', async function () {
    const result = await getEndpoint('candidates');
    expect(result.data).to.have.length(3);
  });

  it('should return a meaningful error when creating an entry with incomplete data', async function () {
    try {
      const createResult = await postEndpoint('candidates', {
        firstName: 'TestFirst1',
        lastName: 'TestLast1',
        district: 'WA-01',
      });
    } catch (error) {
      expect(error.response.status).to.eq(400);
      expect(error.response.data.error).to.eq('Validation failed. field: Office is required');
    }
  });

  it('should return a meaningful error when getting, updating, or deleting a non-existant entry', async function () {
    try {
      await getEndpointById('candidates', 'SOME NONESENSE');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Candidate not found');
    }

    try {
      await deleteEndpoint('candidates', 'SOME NONESENSE');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Candidate not found');
    }
  });

  it('should gracefully handle malicious inputs', async function () {
    try {
      await getEndpointById('candidates', 'Robert\'); DROP TABLE candidates; --');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Candidate not found');
    }

    try {
      await deleteEndpoint('candidates', 'Robert\'); DROP TABLE candidates; --');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Candidate not found');
    }
  });

  describe('When the table is empty', function () {
    this.beforeEach(async function () {
      await clearDB();
    });

    it('should gracefully return no results for getAll', async function () {
      const result = await getEndpoint('candidates');
      expect(result.data).to.have.length(0);
    });
  });

  describe('When a new candidate is created', function () {
    let createdId;

    this.beforeEach(async function () {
      const createResult = await postEndpoint('candidates', {
        firstName: 'TestFirst1',
        lastName: 'TestLast1',
        district: 'WA-01',
        office: 'State Senate',
      });

      expect(createResult.status).to.eq(201);
      createdId = createResult.data.id;
    });

    it('should return a meaningful error when updating an entry with incomplete data', async function () {
      try {
        const createResult = await updateEndpoint('candidates', createdId, {
          firstName: 'TestFirst1',
          lastName: 'TestLast1',
          district: 'WA-01',
        });
      } catch (error) {
        expect(error.response.status).to.eq(400);
        expect(error.response.data.error).to.eq('Validation failed. field: Office is required');
      }
    });

    it('should return the new candidate in both getAll and getById', async function () {
      const getAllResult = await getEndpoint('candidates');
      expect(getAllResult.status).to.eq(200);
      expect(getAllResult.data).to.have.length(4);
      const getAllReturnedIds = getAllResult.data.map((resultObject) => (
        resultObject.id
      ));
      expect(getAllReturnedIds).to.include(createdId);

      const getByIdResult = await getEndpointById('candidates', createdId);
      expect(getByIdResult.status).to.eq(200);
      expect(getByIdResult.data.id).to.eq(createdId);
      expect(getByIdResult.data.firstName).to.eq('TestFirst1');
    });

    describe('and the new candidate is deleted via a post to the deletions endpoint', function () {
      this.beforeEach(async function () {
        const deleteResult = await postDeletionEndpoint('candidates', createdId);
        expect(deleteResult.status).to.eq(200);
      });

      it('deletes the candidate', async function () {
        const getAllResult = await getEndpoint('candidates');
        expect(getAllResult.status).to.eq(200);
        expect(getAllResult.data).to.have.length(3);
        const getAllReturnedIds = getAllResult.data.map((resultObject) => (
          resultObject.id
        ));
        expect(getAllReturnedIds).to.not.include(createdId);

        try {
          await getEndpointById('candidates', createdId);
        } catch (error) {
          expect(error.response.status).to.eq(404);
          expect(error.response.data.error).to.eq('Candidate not found');
        }
      });
    });

    describe('and the new candidate is deleted through the delete operation', function () {
      this.beforeEach(async function () {
        const deleteResult = await deleteEndpoint('candidates', createdId);
        expect(deleteResult.status).to.eq(200);
      });

      it('deletes the candidate', async function () {
        const getAllResult = await getEndpoint('candidates');
        expect(getAllResult.status).to.eq(200);
        expect(getAllResult.data).to.have.length(3);
        const getAllReturnedIds = getAllResult.data.map((resultObject) => (
          resultObject.id
        ));
        expect(getAllReturnedIds).to.not.include(createdId);

        try {
          await getEndpointById('candidates', createdId);
        } catch (error) {
          expect(error.response.status).to.eq(404);
          expect(error.response.data.error).to.eq('Candidate not found');
        }
      });

      it('can then find the deleted candidate from the getDeletions endpoint', async function () {
        const getDeletionsResult = await getDeletionsEndpoint('candidates');
        expect(getDeletionsResult.data).to.have.length(1);
        expect(getDeletionsResult.data[0].id).to.eq(createdId);
      });

      describe('and the deletion is then reverted', function () {
        this.beforeEach(async function () {
          const revertResult = await deleteDeletionEndpoint('candidates', createdId);
          expect(revertResult.status).to.eq(200);
        });

        it('should find the deleted candidate again, and return no results from getDeletions', async function () {
          const getAllResult = await getEndpoint('candidates');
          expect(getAllResult.status).to.eq(200);
          expect(getAllResult.data).to.have.length(4);
          const getAllReturnedIds = getAllResult.data.map((resultObject) => (
            resultObject.id
          ));
          expect(getAllReturnedIds).to.include(createdId);

          const getByIdResult = await getEndpointById('candidates', createdId);
          expect(getByIdResult.status).to.eq(200);
          expect(getByIdResult.data.id).to.eq(createdId);
          expect(getByIdResult.data.firstName).to.eq('TestFirst1');

          const getDeletionsResult = await getDeletionsEndpoint('candidates');
          expect(getDeletionsResult.data).to.have.length(0);
        });
      });
    });

    describe('and the new candidate is updated', function () {
      this.beforeEach(async function () {
        const updateResult = await updateEndpoint('candidates', createdId, {
          firstName: 'ChangedTestFirst1',
          lastName: 'TestLast1',
          district: 'WA-01',
          office: 'State Senate',
        });
        expect(updateResult.status).to.eq(200);
      });

      it('updates the candidate', async function () {
        const getByIdResult = await getEndpointById('candidates', createdId);
        expect(getByIdResult.status).to.eq(200);
        expect(getByIdResult.data.id).to.eq(createdId);
        expect(getByIdResult.data.firstName).to.eq('ChangedTestFirst1');
        expect(getByIdResult.data.lastName).to.eq('TestLast1')
      });
    })
  });

});