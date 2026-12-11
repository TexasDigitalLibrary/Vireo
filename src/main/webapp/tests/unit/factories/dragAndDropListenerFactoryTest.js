describe('factory: DragAndDropListenerFactory', function () {
    var q, rootScope, DragAndDropListenerFactory, MockedUser, ModalService;

    var reorderResponse = function (status) {
        return {
            body: angular.toJson({
                meta: {
                    status: status
                }
            })
        };
    };

    var names = function (list) {
        return list.map(function (item) {
            return item.name;
        });
    };

    var buildList = function () {
        return [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
    };

    var buildControls = function (overrides) {
        var config = {
            trashId: 'test-trash',
            dragging: false,
            select: function (index) {
                config.selected = index;
            },
            model: [],
            confirm: '#testConfirmRemoveModal',
            reorder: function (src, dest) {
                config.reordered = {
                    src: src,
                    dest: dest
                };
                return q.when(reorderResponse('SUCCESS'));
            },
            container: '#test-container'
        };

        angular.extend(config, overrides || {});

        return {
            config: config,
            controls: DragAndDropListenerFactory.buildDragControls(config)
        };
    };

    beforeEach(function () {
        module('core');
        module('vireo');
        module('mock.user', function ($provide) {
            var User = function () {
                return MockedUser;
            };
            $provide.value('User', User);
        });
        module('mock.userService');
        module('mock.modalService');

        inject(function ($q, $rootScope, _DragAndDropListenerFactory_, _ModalService_) {
            q = $q;
            rootScope = $rootScope;
            MockedUser = new mockUser($q);
            DragAndDropListenerFactory = _DragAndDropListenerFactory_;
            ModalService = _ModalService_;
        });
    });

    describe('Keyboard alternatives to dragging', function () {

        it('canReorder should report whether the list has a reorder end point', function () {
            expect(buildControls().controls.canReorder()).toBe(true);
            expect(buildControls({ reorder: undefined }).controls.canReorder()).toBe(false);
        });

        it('canRemove should report whether the list has a select function and confirmation modal', function () {
            expect(buildControls().controls.canRemove()).toBe(true);
            expect(buildControls({ confirm: undefined }).controls.canRemove()).toBe(false);
            expect(buildControls({ select: undefined }).controls.canRemove()).toBe(false);
        });

        it('removeAt should select the item and open the modal the trash can opens', function () {
            var built = buildControls({ model: buildList() });

            spyOn(ModalService, 'openModal');

            built.controls.removeAt(2);

            expect(built.config.selected).toBe(2);
            expect(ModalService.openModal).toHaveBeenCalledWith('#testConfirmRemoveModal');
        });

        it('removeAt should do nothing when the list has no confirmation modal', function () {
            var built = buildControls({ confirm: undefined });

            spyOn(ModalService, 'openModal');

            built.controls.removeAt(0);

            expect(built.config.selected).toBeUndefined();
            expect(ModalService.openModal).not.toHaveBeenCalled();
        });

        it('moveItem should move the item and send one based positions', function () {
            var list = buildList();
            var built = buildControls({ model: list });
            var moved;

            built.controls.moveItem(list, 2, 1).then(function (result) {
                moved = result;
            });
            rootScope.$digest();

            expect(names(list)).toEqual(['a', 'c', 'b']);
            expect(built.config.reordered).toEqual({ src: 3, dest: 2 });
            expect(moved).toBe(true);
        });

        it('moveItem should put the item back when the server rejects the reorder', function () {
            var list = buildList();
            var built = buildControls({
                model: list,
                reorder: function () {
                    return q.when(reorderResponse('ERROR'));
                }
            });
            var moved;

            built.controls.moveItem(list, 0, 1).then(function (result) {
                moved = result;
            });
            rootScope.$digest();

            expect(names(list)).toEqual(['a', 'b', 'c']);
            expect(moved).toBe(false);
        });

        it('moveItem should put the item back when the reorder request fails', function () {
            var list = buildList();
            var built = buildControls({
                model: list,
                reorder: function () {
                    return q.reject('network');
                }
            });
            var moved;

            built.controls.moveItem(list, 0, 1).then(function (result) {
                moved = result;
            });
            rootScope.$digest();

            expect(names(list)).toEqual(['a', 'b', 'c']);
            expect(moved).toBe(false);
        });

        it('moveItem should ignore moves past either end of the list', function () {
            var list = buildList();
            var built = buildControls({ model: list });

            built.controls.moveItem(list, 0, -1);
            built.controls.moveItem(list, 2, 3);
            rootScope.$digest();

            expect(names(list)).toEqual(['a', 'b', 'c']);
            expect(built.config.reordered).toBeUndefined();
        });

        it('moveItem should do nothing when the list has no reorder end point', function () {
            var list = buildList();
            var built = buildControls({ model: list, reorder: undefined });

            built.controls.moveItem(list, 0, 1);
            rootScope.$digest();

            expect(names(list)).toEqual(['a', 'b', 'c']);
        });
    });
});
