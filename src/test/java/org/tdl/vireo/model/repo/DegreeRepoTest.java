package org.tdl.vireo.model.repo;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import java.util.stream.Collectors;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.tdl.vireo.model.Degree;

public class DegreeRepoTest extends AbstractRepoTest {

    @BeforeEach
    public void setup() {
        degreeLevel = degreeLevelRepo.create(TEST_DEGREE_LEVEL);
    }

    @Override
    @Test
    public void testCreate() {
        Degree degree = degreeRepo.create(TEST_DEGREE_NAME, degreeLevel);
        assertEquals(1, degreeRepo.count(), "The repository did not save the entity!");
        assertEquals(TEST_DEGREE_NAME, degree.getName(), "Saved entity did not contain the name!");
        assertEquals(degreeLevel.getName(), degree.getLevel().getName(), "Saved entity did not contain the degree level!");
    }

    @Override
    @Test
    public void testDuplication() {
        degreeRepo.create(TEST_DEGREE_NAME, degreeLevel);
        try {
            degreeRepo.create(TEST_DEGREE_NAME, degreeLevel);
        } catch (DataIntegrityViolationException e) {
            /* SUCCESS */
        }
        assertEquals(1, degreeRepo.count(), "The repository duplicated entity!");
    }

    @Override
    @Test
    public void testDelete() {
        Degree degree = degreeRepo.create(TEST_DEGREE_NAME, degreeLevel);
        degreeRepo.delete(degree);
        assertEquals(0, degreeRepo.count(), "The entity was not deleted!");
    }

    @Autowired
    private PlatformTransactionManager transactionManager;

    // The list broadcast after a remove must carry the renumbered positions, even when
    // the entities were already loaded earlier in the same request.
    @Test
    public void testRemoveRenumbersLoadedPositions() {
        degreeRepo.create("First", degreeLevel);
        degreeRepo.create("Second", degreeLevel);
        degreeRepo.create("Third", degreeLevel);

        List<Long> positions = new TransactionTemplate(transactionManager).execute(status -> {
            List<Degree> loaded = degreeRepo.findAllByOrderByPositionAsc();
            degreeRepo.remove(loaded.get(1));
            return degreeRepo.findAllByOrderByPositionAsc().stream().map(Degree::getPosition).collect(Collectors.toList());
        });

        assertEquals(List.of(1L, 2L), positions, "Positions after the removed degree were not renumbered!");
    }

    @Override
    @Test
    public void testCascade() {

    }

    @AfterEach
    public void cleanUp() {
        degreeRepo.deleteAll();
        degreeLevelRepo.deleteAll();
    }

}
