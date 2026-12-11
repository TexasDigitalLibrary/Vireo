vireo.directive("draganddroplist", function($filter, $timeout) {
	return {
		templateUrl: function(elem, attr) {
			if(attr.listView !== undefined) {
				return attr.listView;
			} else {
				return 'views/directives/dragAndDropList.html';
			}
		},
		restrict: 'E',
		scope: {
			'dragging': '=',
			'scopeValue': '=',
			'listeners': '=',
			'edit': '&',
			'toString': '&',
			'itemView': '@',
			'sortLabel': '@',
			'sortColumn': '@',
			'sortAction': '=',
			'sortActionSort': '=',
			'sortMethod': '&',
            'textFilter': '=?',
            'selectedFilter': '=?',
            'textFilterValue': '=?',
            'passiveFilter': '=?',
            'allowRemove': '=?',
			'isEditable': '&',
		},
		controller: function($scope) {

            if(!$scope.textFilterValue) $scope.textFilterValue = {};

            $scope.setSelectedFilter = function(filter) {
                $scope.selectedFilter = filter;
            };

			if(typeof $scope.itemView == 'undefined') {
				$scope.itemView = 'views/directives/dragAndDropItem.html';
			}

            // Buttons that do what dragging does, so reordering and removing items
            // works from the keyboard too. See issue #1674.

            $scope.itemControlsView = 'views/directives/dragAndDropItemControls.html';

            // Prefix for the control ids, unique per list since a page can show several.
            $scope.listId = 'dnd-list-' + $scope.$id;

            $scope.announcement = '';

            $scope.canReorder = function () {
                return !!($scope.listeners && angular.isFunction($scope.listeners.canReorder) && $scope.listeners.canReorder());
            };

            // Lists without a trash can, such as the embargo tables, delete items
            // elsewhere and opt out with allow-remove="false".
            $scope.canRemove = function () {
                if ($scope.allowRemove === false) {
                    return false;
                }
                return !!($scope.listeners && angular.isFunction($scope.listeners.canRemove) && $scope.listeners.canRemove());
            };

            // Names the row a control acts on, so a screen reader announces
            // "Remove Masters of Science" rather than just "Remove".
            $scope.itemLabel = function (item) {
                var parts = [];

                if (item) {
                    angular.forEach($scope.properties, function (property) {
                        var value = item[property];
                        if (angular.isString(value) || angular.isNumber(value)) {
                            parts.push(value);
                        } else if (value && angular.isString(value.name)) {
                            parts.push(value.name);
                        }
                    });
                }

                if (parts.length > 0) {
                    return parts.join(' ');
                }

                // The table view passes column headings rather than item keys as
                // properties, so fall back to whatever the item calls itself.
                return (item && (item.name || item.label || item.gloss || item.value)) || 'item';
            };

            // While a filter hides rows, a row's position on screen is not its position
            // in the list the reorder end points count against, so moving is disabled.
            $scope.isFiltered = function () {
                if (!angular.isArray($scope.scopeValue)) {
                    return false;
                }
                var shown = $filter('filter')($scope.scopeValue, $scope.textFilterValue);
                shown = $filter('filter')(shown, $scope.passiveFilter);
                return shown.length !== $scope.scopeValue.length;
            };

            var controlId = function (direction, index) {
                return $scope.listId + '-move-' + direction + '-' + index;
            };

            $scope.controlId = controlId;

            // The moved row re-renders, and its button may now be disabled at the
            // top or bottom of the list, so put the focus back on the row explicitly.
            var refocus = function (direction, index) {
                $timeout(function () {
                    var other = direction === 'up' ? 'down' : 'up';
                    var target = document.getElementById(controlId(direction, index));
                    if (!target || target.disabled) {
                        target = document.getElementById(controlId(other, index));
                    }
                    if (target && !target.disabled) {
                        target.focus();
                    }
                });
            };

            var move = function (index, offset, direction) {
                var list = $scope.scopeValue;
                var item = angular.isArray(list) ? list[index] : undefined;
                var destination = index + offset;

                $scope.listeners.moveItem(list, index, destination).then(function (moved) {
                    if (moved) {
                        $scope.announcement = 'Moved ' + $scope.itemLabel(item) + ' to position ' + (destination + 1) + ' of ' + list.length + '.';
                        refocus(direction, destination);
                    } else if (moved === false && item) {
                        $scope.announcement = 'Could not move ' + $scope.itemLabel(item) + '.';
                        refocus(direction, index);
                    }
                });
            };

            $scope.moveUp = function (index) {
                move(index, -1, 'up');
            };

            $scope.moveDown = function (index) {
                move(index, 1, 'down');
            };

            // Not "removeItem": the buttons sit inside the as-sortable list, whose scope
            // already has a removeItem that silently splices the row out of the list.
            $scope.removeListItem = function (index) {
                $scope.listeners.removeAt(index);
            };
		},
		link: function($scope, elem, attr) {
			$scope.properties = angular.fromJson(attr.properties);
            $scope.selectedFilter = $scope.properties.length === 1 ? $scope.properties[0] : "";
		}
	};
});
