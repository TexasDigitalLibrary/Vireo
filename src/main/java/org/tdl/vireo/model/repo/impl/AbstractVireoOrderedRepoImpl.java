package org.tdl.vireo.model.repo.impl;

import static edu.tamu.weaver.response.ApiAction.REMOVE;
import static edu.tamu.weaver.response.ApiStatus.SUCCESS;

import javax.persistence.EntityManager;
import javax.persistence.PersistenceContext;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import edu.tamu.weaver.data.model.WeaverOrderedEntity;
import edu.tamu.weaver.data.model.repo.WeaverOrderedRepo;
import edu.tamu.weaver.data.model.repo.impl.AbstractWeaverOrderedRepoImpl;
import edu.tamu.weaver.data.service.OrderedEntityService;
import edu.tamu.weaver.response.ApiResponse;

/**
 * Ordered repository base that broadcasts correct positions after a remove.
 *
 * Weaver's remove deletes the entity and closes the gap with a bulk update
 * (position = position - 1 for everything below it). A bulk update does not
 * touch entities already loaded in the persistence context, and with
 * open-in-view the context lives for the whole request. The list Weaver then
 * broadcasts is read back through that context, so it carries the old
 * positions: deleting item 17 shows 16 followed by 18 until the page is
 * reloaded. Weaver's own reorder clears the context for the same reason.
 */
public abstract class AbstractVireoOrderedRepoImpl<M extends WeaverOrderedEntity, R extends WeaverOrderedRepo<M>> extends AbstractWeaverOrderedRepoImpl<M, R> {

    @Autowired
    private OrderedEntityService orderedEntityService;

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    @Transactional
    public void remove(M model) {
        orderedEntityService.remove(weaverRepo, getModelClass(), model.getPosition());
        refreshPersistenceContext(entityManager);
        simpMessagingTemplate.convertAndSend(getChannel(), new ApiResponse(SUCCESS, REMOVE, weaverRepo.findAllByOrderByPositionAsc()));
    }

    /**
     * Write pending changes, then drop the loaded entities so the next read sees
     * what a bulk update did to the rows.
     */
    static void refreshPersistenceContext(EntityManager entityManager) {
        entityManager.flush();
        entityManager.clear();
    }

}
