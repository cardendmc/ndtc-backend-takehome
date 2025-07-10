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

describe('Events Endpoint', function () {
  let existingCandidateId;

  this.beforeEach(async function () {
    await resetDB();
    const existingCandidateResult = await getEndpoint('candidates');
    existingCandidateId = existingCandidateResult.data[0].id;
  });

  it('should retrieve the seed data events', async function () {
    const result = await getEndpoint('events');
    expect(result.data).to.have.length(2);
  });

  it('should return a meaningful error when creating an entry with incomplete data', async function () {
    try {
      const createResult = await postEndpoint('events', {
        candidateId: existingCandidateId,
        name: 'TestEvent1',
        date: new Date(),
        startTime: '9:00',
      });
    } catch (error) {
      expect(error.response.status).to.eq(400);
      expect(error.response.data.error).to.eq('Validation failed. field: Valid end time is required');
    }
  });

  it('should return a meaningful error when getting, updating, or deleting a non-existant entry', async function () {
    try {
      await getEndpointById('events', 'SOME NONESENSE');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Event not found');
    }

    try {
      await deleteEndpoint('events', 'SOME NONESENSE');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Event not found');
    }
  });

  it('should gracefully handle malicious inputs', async function () {
    try {
      await getEndpointById('events', 'Robert\'); DROP TABLE events; --');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Event not found');
    }

    try {
      await deleteEndpoint('events', 'Robert\'); DROP TABLE events; --');
    } catch (error) {
      expect(error.response.status).to.eq(404);
      expect(error.response.data.error).to.eq('Event not found');
    }
  });

  describe('When the table is empty', function () {
    this.beforeEach(async function () {
      await clearDB();
    });

    it('should gracefully return no results for getAll', async function () {
      const result = await getEndpoint('events');
      expect(result.data).to.have.length(0);
    });
  });

  describe('When a new event is created', function () {
    let createdId;

    this.beforeEach(async function () {
      const createResult = await postEndpoint('events', {
        candidateId: existingCandidateId,
        name: 'TestEvent1',
        date: new Date(),
        startTime: '9:00',
        endTime: '20:59',
      });

      expect(createResult.status).to.eq(201);
      createdId = createResult.data.id;
    });

    it('should return a meaningful error when updating an entry with incomplete data', async function () {
      try {
        const createResult = await updateEndpoint('events', createdId, {
          candidateId: existingCandidateId,
          name: 'TestEvent1',
          date: new Date(),
          startTime: '9:00',
        });
      } catch (error) {
        expect(error.response.status).to.eq(400);
        expect(error.response.data.error).to.eq('Validation failed. field: Valid end time is required');
      }
    });

    it('should return the new event in both getAll and getById', async function () {
      const getAllResult = await getEndpoint('events');
      expect(getAllResult.status).to.eq(200);
      expect(getAllResult.data).to.have.length(3);
      const getAllReturnedIds = getAllResult.data.map((resultObject) => (
        resultObject.id
      ));
      expect(getAllReturnedIds).to.include(createdId);

      const getByIdResult = await getEndpointById('events', createdId);
      expect(getByIdResult.status).to.eq(200);
      expect(getByIdResult.data.id).to.eq(createdId);
      expect(getByIdResult.data.name).to.eq('TestEvent1');
      expect(getByIdResult.data.moneyRaised).to.eq(0);
    });

    describe('and a new attendance is created for the event', function () {
      let newAttendanceId1;

      this.beforeEach(async function () {
        const createAttendanceResult = await postEndpoint('attendances', {
          eventId: createdId,
          firstName: 'Derik',
          lastName: 'Carden',
          email: 'cardendmc@gmail.com',
          donationAmount: 5,
        });
        newAttendanceId1 = createAttendanceResult.data.id;
      });

      it('increments money raised correctly', async function () {
        const getByIdResult = await getEndpointById('events', createdId);
        expect(getByIdResult.data.moneyRaised).to.eq(5);
      })

      describe('and another new attendance is created for the event', function () {
        let newAttendanceId2;

        this.beforeEach(async function () {
          const createAttendanceResult = await postEndpoint('attendances', {
            eventId: createdId,
            firstName: 'Rachel',
            lastName: 'Carden',
            email: 'wifesemail@gmail.com',
            donationAmount: 7,
          });
          newAttendanceId2 = createAttendanceResult.data.id;
        });

        it('increments money raised correctly, combining both values', async function () {
          const getByIdResult = await getEndpointById('events', createdId);
          expect(getByIdResult.data.moneyRaised).to.eq(12);
        });

        it('decrements the amount raised after attendance deletions', async function () {
          await deleteEndpoint('attendances', newAttendanceId1);
          const getByIdResult = await getEndpointById('events', createdId);
          expect(getByIdResult.data.moneyRaised).to.eq(7);
        });
      });
    });

    describe('and the new event is deleted via a post to the deletions endpoint', function () {
      this.beforeEach(async function () {
        const deleteResult = await postDeletionEndpoint('events', createdId);
        expect(deleteResult.status).to.eq(200);
      });

      it('deletes the event', async function () {
        const getAllResult = await getEndpoint('events');
        expect(getAllResult.status).to.eq(200);
        expect(getAllResult.data).to.have.length(2);
        const getAllReturnedIds = getAllResult.data.map((resultObject) => (
          resultObject.id
        ));
        expect(getAllReturnedIds).to.not.include(createdId);

        try {
          await getEndpointById('events', createdId);
        } catch (error) {
          expect(error.response.status).to.eq(404);
          expect(error.response.data.error).to.eq('Event not found');
        }
      });
    });

    describe('and the new event is deleted through the delete operation', function () {
      this.beforeEach(async function () {
        const deleteResult = await deleteEndpoint('events', createdId);
        expect(deleteResult.status).to.eq(200);
      });

      it('deletes the event', async function () {
        const getAllResult = await getEndpoint('events');
        expect(getAllResult.status).to.eq(200);
        expect(getAllResult.data).to.have.length(2);
        const getAllReturnedIds = getAllResult.data.map((resultObject) => (
          resultObject.id
        ));
        expect(getAllReturnedIds).to.not.include(createdId);

        try {
          await getEndpointById('events', createdId);
        } catch (error) {
          expect(error.response.status).to.eq(404);
          expect(error.response.data.error).to.eq('Event not found');
        }
      });

      it('can then find the deleted event from the getDeletions endpoint', async function () {
        const getDeletionsResult = await getDeletionsEndpoint('events');
        expect(getDeletionsResult.data).to.have.length(1);
        expect(getDeletionsResult.data[0].id).to.eq(createdId);
      });

      describe('and the deletion is then reverted', function () {
        this.beforeEach(async function () {
          const revertResult = await deleteDeletionEndpoint('events', createdId);
          expect(revertResult.status).to.eq(200);
        });

        it('should find the deleted event again, and return no results from getDeletions', async function () {
          const getAllResult = await getEndpoint('events');
          expect(getAllResult.status).to.eq(200);
          expect(getAllResult.data).to.have.length(3);
          const getAllReturnedIds = getAllResult.data.map((resultObject) => (
            resultObject.id
          ));
          expect(getAllReturnedIds).to.include(createdId);

          const getByIdResult = await getEndpointById('events', createdId);
          expect(getByIdResult.status).to.eq(200);
          expect(getByIdResult.data.id).to.eq(createdId);
          expect(getByIdResult.data.name).to.eq('TestEvent1');

          const getDeletionsResult = await getDeletionsEndpoint('events');
          expect(getDeletionsResult.data).to.have.length(0);
        });
      });
    });

    describe('and the new event is updated', function () {
      this.beforeEach(async function () {
        const updateResult = await updateEndpoint('events', createdId, {
          candidateId: existingCandidateId,
          name: 'ChangedTestEvent1',
          date: new Date(),
          startTime: '9:00',
          endTime: '20:59',
        });
        expect(updateResult.status).to.eq(200);
      });

      it('updates the event', async function () {
        const getByIdResult = await getEndpointById('events', createdId);
        expect(getByIdResult.status).to.eq(200);
        expect(getByIdResult.data.id).to.eq(createdId);
        expect(getByIdResult.data.name).to.eq('ChangedTestEvent1');
      });
    })
  });

});